import type { ComputedRef, Ref } from 'vue'
import type { CatalogCategoriesFetchDto, CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogProductResponseItem, CatalogResponse } from '#shared/types/client/response/catalog.response'
import type { CategoriesInitResponse } from '#shared/types/client/response/categories-init.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'
import type { CatalogStateSnapshot } from '~/modules/catalog/utils/catalog-dto'

import { apiFetch } from '~/common/api/client'
import {
  buildCatalogDtoFromFilters,
  isSameCatalogFilters,
  isSameCatalogState
} from '~/modules/catalog/utils/catalog-dto'

export interface CatalogFetchState {
  isLoading: Ref<boolean>
  isLoadingMore: Ref<boolean>
  isLoaded: Ref<boolean>
  items: Ref<CatalogProductResponseItem[]>
  filters: Ref<CatalogFilters>
  mode: Ref<CatalogMode>
  page: Ref<number>
  rentalPointId: Ref<string | null>
  total: Ref<number>
  pageSize: Ref<number>
  hasMore: Ref<boolean>
  loadedState: Ref<CatalogStateSnapshot | null>
  categoryItems: Ref<CategoriesInitResponse>
  isCategoriesLoading: Ref<boolean>
  loadedCategoriesKey: Ref<string | null>
  categoriesDto: ComputedRef<CatalogCategoriesFetchDto>
  categoriesKey: ComputedRef<string>
  isCategoriesLoaded: ComputedRef<boolean>
}

function activeRentalPointId(state: CatalogFetchState) {
  if (state.mode.value === 'sale') {
    return null
  }

  return state.rentalPointId.value
}

export function createCatalogRequests() {
  let categoriesRequest: Promise<void> | null = null
  let categoriesRequestKey: string | null = null
  let categoriesRequestId = 0
  let catalogRequestId = 0
  let catalogRequestState: CatalogStateSnapshot | null = null

  async function loadCategories(state: CatalogFetchState) {
    const key = state.categoriesKey.value

    if (categoriesRequest && categoriesRequestKey === key) {
      return categoriesRequest
    }

    const requestId = ++categoriesRequestId
    categoriesRequest = null
    categoriesRequestKey = null

    if (state.isCategoriesLoaded.value) {
      state.isCategoriesLoading.value = false
      return
    }

    state.isCategoriesLoading.value = true
    categoriesRequestKey = key
    categoriesRequest = (async () => {
      try {
        const response = await apiFetch<CategoriesInitResponse>('/api/catalog/categories', {
          method: 'POST',
          body: { ...state.categoriesDto.value },
          alerts: { error: true }
        })

        if (requestId !== categoriesRequestId || key !== state.categoriesKey.value) {
          return
        }

        state.categoryItems.value = response
        state.loadedCategoriesKey.value = key
      } finally {
        if (requestId === categoriesRequestId) {
          state.isCategoriesLoading.value = false
          categoriesRequest = null
          categoriesRequestKey = null
        }
      }
    })()

    return categoriesRequest
  }

  async function fetchCatalog(state: CatalogFetchState, targetPage = state.page.value, append = false) {
    const requestState: CatalogStateSnapshot = {
      mode: state.mode.value,
      filters: { ...state.filters.value },
      page: targetPage,
      rentalPointId: activeRentalPointId(state)
    }

    if (append) {
      if (state.isLoading.value || state.isLoadingMore.value || !state.hasMore.value) {
        return
      }

      state.isLoadingMore.value = true
    } else if (state.isLoading.value && isSameCatalogState(catalogRequestState, requestState)) {
      return
    } else {
      state.isLoading.value = true
      state.isLoadingMore.value = false
    }

    const requestId = ++catalogRequestId
    catalogRequestState = requestState

    try {
      const response = await apiFetch<CatalogResponse>('/api/catalog/available', {
        method: 'POST',
        body: {
          ...buildCatalogDtoFromFilters(
            requestState.filters,
            targetPage,
            requestState.rentalPointId,
            requestState.mode
          )
        }
      })

      if (requestId !== catalogRequestId
        || requestState.mode !== state.mode.value
        || !isSameCatalogFilters(requestState.filters, state.filters.value)
        || requestState.rentalPointId !== activeRentalPointId(state)) {
        return
      }

      state.items.value = append
        ? [...state.items.value, ...response.items]
        : response.items
      state.page.value = response.page
      state.total.value = response.total
      state.pageSize.value = response.pageSize
      state.hasMore.value = response.hasMore
      state.isLoaded.value = true
      state.loadedState.value = {
        ...requestState,
        page: response.page
      }
    } finally {
      if (requestId === catalogRequestId) {
        state.isLoading.value = false
        state.isLoadingMore.value = false
        catalogRequestState = null
      }
    }
  }

  function clear() {
    catalogRequestId++
    catalogRequestState = null
    categoriesRequestId++
    categoriesRequest = null
    categoriesRequestKey = null
  }

  return {
    loadCategories,
    fetchCatalog,
    clear
  }
}
