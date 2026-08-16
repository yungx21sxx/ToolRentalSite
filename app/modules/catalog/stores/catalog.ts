import type { CatalogProductResponseItem, CatalogResponse } from '#shared/types/client/response/catalog.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { DEFAULT_RENTAL_POINT_ID } from '#shared/config/rental-points'
import { apiFetch } from '~/common/api/client'
import {
  buildCatalogDtoFromFilters,
  buildCatalogQueryFromFilters,
  createDefaultCatalogFilters,
  isSameCatalogFilters,
  normalizeCatalogFilters
} from '~/modules/catalog/utils/catalog-dto'

interface CatalogStateSnapshot {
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

  return isSameCatalogFilters(left.filters, right.filters)
    && left.page === right.page
    && left.rentalPointId === right.rentalPointId
}

export const useCatalogStore = defineStore('catalog', () => {
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const isLoaded = ref(false)
  const items = ref<CatalogProductResponseItem[]>([])
  const filters = ref<CatalogFilters>(createDefaultCatalogFilters())
  const page = ref(1)
  const rentalPointId = ref<string | null>(DEFAULT_RENTAL_POINT_ID)
  const total = ref(0)
  const pageSize = ref(0)
  const hasMore = ref(false)
  const loadedState = ref<CatalogStateSnapshot | null>(null)
  const query = computed(() => buildCatalogQueryFromFilters(filters.value, page.value, rentalPointId.value))
  const currentState = computed<CatalogStateSnapshot>(() => ({
    filters: filters.value,
    page: page.value,
    rentalPointId: rentalPointId.value
  }))
  const isCurrentStateLoaded = computed(() => isSameCatalogState(loadedState.value, currentState.value))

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

  async function fetchCatalog(targetPage = page.value, append = false) {
    if (append) {
      if (isLoading.value || isLoadingMore.value || !hasMore.value) {
        return
      }

      isLoadingMore.value = true
    } else {
      if (isLoading.value) {
        return
      }

      isLoading.value = true
    }

    try {
      const response = await apiFetch<CatalogResponse>('/api/catalog/available', {
        method: 'POST',
        body: {
          ...buildCatalogDtoFromFilters(filters.value, targetPage, rentalPointId.value)
        }
      })

      items.value = append
        ? [...items.value, ...response.items]
        : response.items

      page.value = response.page
      total.value = response.total
      pageSize.value = response.pageSize
      hasMore.value = response.hasMore
      isLoaded.value = true
      loadedState.value = {
        filters: {
          ...filters.value
        },
        page: response.page,
        rentalPointId: rentalPointId.value
      }
    } finally {
      isLoading.value = false
      isLoadingMore.value = false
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
    rentalPointId.value = value?.trim() || DEFAULT_RENTAL_POINT_ID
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
    filters.value = normalizeCatalogFilters(nextState.filters)
    page.value = normalizePage(nextState.page)
    rentalPointId.value = nextState.rentalPointId?.trim() || DEFAULT_RENTAL_POINT_ID
  }

  async function load() {
    await fetchCatalog()
  }

  async function reload(nextFilters?: Partial<CatalogFilters>, nextPage = page.value) {
    if (nextFilters) {
      setFilters(nextFilters)
    }

    setPage(nextPage)
    await fetchCatalog(nextPage)
  }

  async function loadMore() {
    if (!hasMore.value) {
      return
    }

    await fetchCatalog(page.value + 1, true)
  }

  function clear() {
    items.value = []
    filters.value = createDefaultCatalogFilters()
    page.value = 1
    rentalPointId.value = DEFAULT_RENTAL_POINT_ID
    total.value = 0
    pageSize.value = 0
    hasMore.value = false
    isLoading.value = false
    isLoadingMore.value = false
    isLoaded.value = false
    loadedState.value = null
  }

  return {
    isLoading,
    isLoadingMore,
    isLoaded,
    isEmpty,
    items,
    filters,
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
