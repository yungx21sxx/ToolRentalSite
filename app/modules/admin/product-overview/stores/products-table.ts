import type { AdminProductsSortBy, ProductTableFetchDto } from '#shared/types/admin/dto/product-table-fetch.dto'
import type { AdminProductTableFiltersResponse } from '#shared/types/admin/response/product-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  SEARCH_DEBOUNCE_MS
} from '../constants/product-table'

export const useAdminProductsTableStore = defineStore('admin-products-table', () => {
  const page = ref(DEFAULT_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const rawSearchQuery = ref('')
  const debouncedSearchQuery = ref('')
  const categoryUUID = ref<string | null>(null)
  const subcategoryUUID = ref<string | null>(null)
  const rentPointUUID = ref<string | null>(null)
  const sortBy = ref<AdminProductsSortBy>('default')
  const filterOptions = ref<AdminProductTableFiltersResponse>({
    categories: [],
    rentalPoints: []
  })

  let searchTimeoutId: ReturnType<typeof setTimeout> | null = null

  const categoryOptions = computed(() => {
    return [
      { label: 'Все категории', value: 'all' },
      ...filterOptions.value.categories.map(category => ({
        label: category.name,
        value: category.id
      }))
    ]
  })

  const availableSubcategories = computed(() => {
    if (!categoryUUID.value) {
      return []
    }

    return filterOptions.value.categories.find(category => category.id === categoryUUID.value)?.subcategories ?? []
  })

  const subcategoryOptions = computed(() => {
    return [
      { label: 'Все подкатегории', value: 'all' },
      ...availableSubcategories.value.map(subcategory => ({
        label: subcategory.name,
        value: subcategory.id
      }))
    ]
  })

  const rentalPointOptions = computed(() => {
    return [
      { label: 'Все пункты', value: 'all' },
      ...filterOptions.value.rentalPoints.map(point => ({
        label: point.label,
        value: point.id
      }))
    ]
  })

  const categoryModel = computed({
    get: () => categoryUUID.value ?? 'all',
    set: (value: string | number | null) => {
      categoryUUID.value = typeof value === 'string' && value !== 'all' ? value : null

      const hasSelectedSubcategory = availableSubcategories.value.some(
        subcategory => subcategory.id === subcategoryUUID.value
      )

      if (!hasSelectedSubcategory) {
        subcategoryUUID.value = null
      }

      page.value = DEFAULT_PAGE
    }
  })

  const subcategoryModel = computed({
    get: () => subcategoryUUID.value ?? 'all',
    set: (value: string | number | null) => {
      subcategoryUUID.value = typeof value === 'string' && value !== 'all' ? value : null
      page.value = DEFAULT_PAGE
    }
  })

  const rentalPointModel = computed({
    get: () => rentPointUUID.value ?? 'all',
    set: (value: string | number | null) => {
      rentPointUUID.value = typeof value === 'string' && value !== 'all' ? value : null
      page.value = DEFAULT_PAGE
    }
  })

  const sortModel = computed({
    get: () => sortBy.value,
    set: (value: string | number | null) => {
      sortBy.value = typeof value === 'string'
        ? value as AdminProductsSortBy
        : 'default'
      page.value = DEFAULT_PAGE
    }
  })

  const pageSizeModel = computed({
    get: () => pageSize.value,
    set: (value: string | number | null) => {
      pageSize.value = typeof value === 'number' ? value : DEFAULT_PAGE_SIZE
      page.value = DEFAULT_PAGE
    }
  })

  const requestBody = computed<ProductTableFetchDto>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    search: debouncedSearchQuery.value || null,
    filters: {
      categoryUUID: categoryUUID.value,
      subcategoryUUID: subcategoryUUID.value,
      rentPointUUID: rentPointUUID.value,
      sortBy: sortBy.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      debouncedSearchQuery.value
      || categoryUUID.value
      || subcategoryUUID.value
      || rentPointUUID.value
      || sortBy.value !== 'default'
      || pageSize.value !== DEFAULT_PAGE_SIZE
    )
  })

  function updateFilterOptions(options: AdminProductTableFiltersResponse) {
    filterOptions.value = options

    const categoryStillExists = filterOptions.value.categories.some(
      category => category.id === categoryUUID.value
    )

    if (!categoryStillExists) {
      categoryUUID.value = null
      subcategoryUUID.value = null
    }

    const subcategoryStillExists = availableSubcategories.value.some(
      subcategory => subcategory.id === subcategoryUUID.value
    )

    if (!subcategoryStillExists) {
      subcategoryUUID.value = null
    }

    const rentalPointStillExists = filterOptions.value.rentalPoints.some(
      point => point.id === rentPointUUID.value
    )

    if (!rentalPointStillExists) {
      rentPointUUID.value = null
    }
  }

  function applySearchQuery(value: string) {
    rawSearchQuery.value = value

    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
    }

    searchTimeoutId = setTimeout(() => {
      debouncedSearchQuery.value = value.trim()
      page.value = DEFAULT_PAGE
    }, SEARCH_DEBOUNCE_MS)
  }

  function setPage(nextPage: number) {
    page.value = Math.max(DEFAULT_PAGE, nextPage)
  }

  function syncPageWithinBounds(pageCount: number) {
    page.value = Math.min(page.value, Math.max(DEFAULT_PAGE, pageCount))
  }

  function resetFilters() {
    rawSearchQuery.value = ''
    debouncedSearchQuery.value = ''
    categoryUUID.value = null
    subcategoryUUID.value = null
    rentPointUUID.value = null
    sortBy.value = 'default'
    pageSize.value = DEFAULT_PAGE_SIZE
    page.value = DEFAULT_PAGE

    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
      searchTimeoutId = null
    }
  }

  function dispose() {
    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
      searchTimeoutId = null
    }
  }

  return {
    page,
    rawSearchQuery,
    requestBody,
    hasActiveFilters,
    categoryOptions,
    subcategoryOptions,
    rentalPointOptions,
    categoryModel,
    subcategoryModel,
    rentalPointModel,
    sortModel,
    pageSizeModel,
    updateFilterOptions,
    applySearchQuery,
    setPage,
    syncPageWithinBounds,
    resetFilters,
    dispose
  }
})
