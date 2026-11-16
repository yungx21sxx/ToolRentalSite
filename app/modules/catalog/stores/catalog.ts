import type { CatalogCategoriesFetchDto, CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogProductResponseItem, CatalogResponse } from '#shared/types/client/response/catalog.response'
import type { CategoriesInitResponse } from '#shared/types/client/response/categories-init.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { apiFetch } from '~/common/api/client'
import {
  buildCatalogDtoFromFilters,
  buildCatalogQueryFromFilters,
  createDefaultCatalogFilters,
  isSameCatalogFilters,
  normalizeCatalogFilters
} from '~/modules/catalog/utils/catalog-dto'

interface CatalogStateSnapshot {
  mode: CatalogMode
  filters: CatalogFilters
  page: number
  rentalPointId: string | null
}

function normalizePage(value: number) {
  if (!Number.isFinite(value) || value <= 0) {
    return 1
  }

  return Math.floor(value)
}

function isSameCatalogState(left: CatalogStateSnapshot | null, right: CatalogStateSnapshot) {
  if (!left) {
    return false
  }

  return left.mode === right.mode
    && isSameCatalogFilters(left.filters, right.filters)
    && left.page === right.page
    && left.rentalPointId === right.rentalPointId
}

export const useCatalogStore = defineStore('catalog', () => {
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const isLoaded = ref(false)
  const items = ref<CatalogProductResponseItem[]>([])
  const filters = ref<CatalogFilters>(createDefaultCatalogFilters())
  const mode = ref<CatalogMode>('rent')
  const page = ref(1)
  const rentalPointId = ref<string | null>(null)
  const total = ref(0)
  const pageSize = ref(0)
  const hasMore = ref(false)
  const loadedState = ref<CatalogStateSnapshot | null>(null)
  const query = computed(() => buildCatalogQueryFromFilters(filters.value, page.value, rentalPointId.value))
  const currentState = computed<CatalogStateSnapshot>(() => ({
    mode: mode.value,
    filters: filters.value,
    page: page.value,
    rentalPointId: mode.value === 'sale' ? null : rentalPointId.value
  }))
  const isCurrentStateLoaded = computed(() => isSameCatalogState(loadedState.value, currentState.value))
  const categoryItems = ref<CategoriesInitResponse>([])
  const isCategoriesLoading = ref(false)
  const loadedCategoriesKey = ref<string | null>(null)
  const categoriesDto = computed<CatalogCategoriesFetchDto>(() => ({
    mode: mode.value,
    orderType: filters.value.orderType ?? 'self-pickup',
    rentalPointId: mode.value === 'sale' || filters.value.orderType === 'delivery'
      ? null
      : rentalPointId.value
  }))
  const categoriesKey = computed(() => JSON.stringify(categoriesDto.value))
  const isCategoriesLoaded = computed(() => loadedCategoriesKey.value === categoriesKey.value)
  const categories = computed(() => categoryItems.value)
  let categoriesRequest: Promise<void> | null = null
  let categoriesRequestKey: string | null = null
  let categoriesRequestId = 0
  let catalogRequestId = 0
  let catalogRequestState: CatalogStateSnapshot | null = null

  const pagination = computed(() => ({
    page: page.value,
    pageSize: pageSize.value,
    total: total.value,
    hasMore: hasMore.value,
    loading: isLoading.value,
    loadingMore: isLoadingMore.value
  }))

  const isEmpty = computed(() => {
    return isLoaded.value && items.value.length === 0
  })

  async function loadCategories() {
    const key = categoriesKey.value

    if (categoriesRequest && categoriesRequestKey === key) {
      return categoriesRequest
    }

    // Invalidate a previous request even when returning to a cached context.
    const requestId = ++categoriesRequestId
    categoriesRequest = null
    categoriesRequestKey = null

    if (isCategoriesLoaded.value) {
      isCategoriesLoading.value = false
      return
    }

    isCategoriesLoading.value = true
    categoriesRequestKey = key
    categoriesRequest = (async () => {
      try {
        const response = await apiFetch<CategoriesInitResponse>('/api/catalog/categories', {
          method: 'POST',
          body: { ...categoriesDto.value },
          alerts: { error: true }
        })

        if (requestId !== categoriesRequestId || key !== categoriesKey.value) {
          return
        }

        categoryItems.value = response
        loadedCategoriesKey.value = key
      } finally {
        if (requestId === categoriesRequestId) {
          isCategoriesLoading.value = false
          categoriesRequest = null
          categoriesRequestKey = null
        }
      }
    })()

    return categoriesRequest
  }

  async function fetchCatalog(targetPage = page.value, append = false) {
    const requestState: CatalogStateSnapshot = {
      mode: mode.value,
      filters: { ...filters.value },
      page: targetPage,
      rentalPointId: mode.value === 'sale' ? null : rentalPointId.value
    }

    if (append) {
      if (isLoading.value || isLoadingMore.value || !hasMore.value) {
        return
      }

      isLoadingMore.value = true
    } else {
      if (isLoading.value && isSameCatalogState(catalogRequestState, requestState)) {
        return
      }

      isLoading.value = true
      isLoadingMore.value = false
    }

    const requestId = ++catalogRequestId
    catalogRequestState = requestState

    try {
      const response = await apiFetch<CatalogResponse>('/api/catalog/available', {
        method: 'POST',
        body: {
          ...buildCatalogDtoFromFilters(requestState.filters, targetPage, requestState.rentalPointId, requestState.mode)
        }
      })

      if (requestId !== catalogRequestId
        || requestState.mode !== mode.value
        || !isSameCatalogFilters(requestState.filters, filters.value)
        || requestState.rentalPointId !== (mode.value === 'sale' ? null : rentalPointId.value)) {
        return
      }

      items.value = append
        ? [...items.value, ...response.items]
        : response.items

      page.value = response.page
      total.value = response.total
      pageSize.value = response.pageSize
      hasMore.value = response.hasMore
      isLoaded.value = true
      loadedState.value = {
        ...requestState,
        page: response.page
      }
    } finally {
      if (requestId === catalogRequestId) {
        isLoading.value = false
        isLoadingMore.value = false
        catalogRequestState = null
      }
    }
  }

  function setFilters(nextFilters: Partial<CatalogFilters>) {
    const normalizedFilters = normalizeCatalogFilters({
      ...filters.value,
      ...nextFilters
    })

    if (isSameCatalogFilters(filters.value, normalizedFilters)) {
      return
    }

    filters.value = normalizedFilters
  }

  function setPage(value: number) {
    page.value = normalizePage(value)
  }

  function setRentalPointId(value: string | null) {
    rentalPointId.value = value?.trim() || null
  }

  function updateFilters(nextFilters: Partial<CatalogFilters>) {
    setFilters(nextFilters)
    setPage(1)
  }

  function selectCategory(categorySlug: string | null) {
    updateFilters({
      category: categorySlug,
      subcategory: null
    })
  }

  function selectSubcategory(categorySlug: string | null, subcategorySlug: string | null) {
    updateFilters({
      category: categorySlug,
      subcategory: subcategorySlug
    })
  }

  function updateRentalPoint(nextRentalPointId: string | null) {
    setRentalPointId(nextRentalPointId)
    setPage(1)
  }

  function applyRouteState(nextState: CatalogStateSnapshot) {
    mode.value = nextState.mode
    filters.value = normalizeCatalogFilters(nextState.filters)
    page.value = normalizePage(nextState.page)
    rentalPointId.value = nextState.mode === 'sale' ? null : nextState.rentalPointId?.trim() || null
  }

  async function loadProducts() {
    if (isCurrentStateLoaded.value) {
      return
    }

    await fetchCatalog()
  }

  async function load() {
    await Promise.all([
      loadCategories(),
      loadProducts()
    ])
  }

  async function reload(nextFilters?: Partial<CatalogFilters>, nextPage = page.value) {
    if (nextFilters) {
      setFilters(nextFilters)
    }

    setPage(nextPage)
    await Promise.all([loadCategories(), fetchCatalog(nextPage)])
  }

  async function loadMore() {
    if (!hasMore.value) {
      return
    }

    await fetchCatalog(page.value + 1, true)
  }

  function clear() {
    catalogRequestId++
    catalogRequestState = null
    categoriesRequestId++
    categoriesRequest = null
    categoriesRequestKey = null
    categoryItems.value = []
    loadedCategoriesKey.value = null
    isCategoriesLoading.value = false
    items.value = []
    filters.value = createDefaultCatalogFilters()
    mode.value = 'rent'
    page.value = 1
    rentalPointId.value = null
    total.value = 0
    pageSize.value = 0
    hasMore.value = false
    isLoading.value = false
    isLoadingMore.value = false
    isLoaded.value = false
    loadedState.value = null
  }

  return {
    categoryItems,
    loadedCategoriesKey,
    categories,
    isCategoriesLoading,
    isCategoriesLoaded,
    loadCategories,
    loadProducts,
    isLoading,
    isLoadingMore,
    isLoaded,
    isEmpty,
    items,
    filters,
    mode,
    query,
    currentState,
    loadedState,
    isCurrentStateLoaded,
    page,
    rentalPointId,
    pagination,
    hasMore,
    total,
    pageSize,
    setFilters,
    updateFilters,
    setPage,
    setRentalPointId,
    updateRentalPoint,
    selectCategory,
    selectSubcategory,
    applyRouteState,
    load,
    reload,
    loadMore,
    clear
  }
})
