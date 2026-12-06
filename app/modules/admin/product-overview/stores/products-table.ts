import type { AdminProductsSortBy, ProductTableFetchDto } from '#shared/types/admin/dto/product-table-fetch.dto'
import type { AdminProductTableFiltersResponse } from '#shared/types/admin/response/product-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  adminProductColumnOptions,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  SEARCH_DEBOUNCE_MS
} from '../constants/product-table'

type ProductSortField = 'createdAt' | 'name' | 'dailyPrice' | 'bookingsCount' | 'profit' | 'salePrice' | 'saleStock' | 'purchasePrice'

interface SortingStateItem {
  id: ProductSortField
  desc: boolean
}

type SortingState = SortingStateItem[]

function mapSortByToSortingState(sortBy: AdminProductsSortBy): SortingState {
  switch (sortBy) {
    case 'default':
      return [{ id: 'createdAt', desc: true }]
    case 'createdAt-asc':
      return [{ id: 'createdAt', desc: false }]
    case 'alphabet-asc':
      return [{ id: 'name', desc: false }]
    case 'alphabet-desc':
      return [{ id: 'name', desc: true }]
    case 'price-asc':
      return [{ id: 'dailyPrice', desc: false }]
    case 'price-desc':
      return [{ id: 'dailyPrice', desc: true }]
    case 'bookings-asc':
      return [{ id: 'bookingsCount', desc: false }]
    case 'bookings-desc':
      return [{ id: 'bookingsCount', desc: true }]
    case 'profit-asc':
      return [{ id: 'profit', desc: false }]
    case 'profit-desc':
      return [{ id: 'profit', desc: true }]
    case 'sale-price-asc':
      return [{ id: 'salePrice', desc: false }]
    case 'sale-price-desc':
      return [{ id: 'salePrice', desc: true }]
    case 'sale-stock-asc':
      return [{ id: 'saleStock', desc: false }]
    case 'sale-stock-desc':
      return [{ id: 'saleStock', desc: true }]
    case 'purchase-price-asc':
      return [{ id: 'purchasePrice', desc: false }]
    case 'purchase-price-desc':
      return [{ id: 'purchasePrice', desc: true }]
    default:
      return [{ id: 'createdAt', desc: true }]
  }
}

function mapSortingStateToSortBy(sortingState?: SortingState): AdminProductsSortBy {
  const sortingItem = sortingState?.[0]

  if (!sortingItem) {
    return 'default'
  }

  switch (sortingItem.id) {
    case 'createdAt':
      return sortingItem.desc ? 'default' : 'createdAt-asc'
    case 'name':
      return sortingItem.desc ? 'alphabet-desc' : 'alphabet-asc'
    case 'dailyPrice':
      return sortingItem.desc ? 'price-desc' : 'price-asc'
    case 'bookingsCount':
      return sortingItem.desc ? 'bookings-desc' : 'bookings-asc'
    case 'profit':
      return sortingItem.desc ? 'profit-desc' : 'profit-asc'
    case 'salePrice':
      return sortingItem.desc ? 'sale-price-desc' : 'sale-price-asc'
    case 'saleStock':
      return sortingItem.desc ? 'sale-stock-desc' : 'sale-stock-asc'
    case 'purchasePrice':
      return sortingItem.desc ? 'purchase-price-desc' : 'purchase-price-asc'
    default:
      return 'default'
  }
}

const saleHiddenColumnIds = ['forRent', 'forSale', 'dailyPrice', 'availableQuantity']

function defaultVisibleColumnIds(saleOnly: boolean) {
  return adminProductColumnOptions
    .map(column => column.id)
    .filter(columnId => !saleOnly || !saleHiddenColumnIds.includes(columnId))
}

function createAdminProductsTableStore(storeId: string, saleOnly = false) {
  return defineStore(storeId, () => {
    const page = ref(DEFAULT_PAGE)
    const pageSize = ref(DEFAULT_PAGE_SIZE)
    const rawSearchQuery = ref('')
    const debouncedSearchQuery = ref('')
    const categoryUUID = ref<string | null>(null)
    const subcategoryUUID = ref<string | null>(null)
    const rentPointUUIDs = ref<string[]>([])
    const forRent = ref(false)
    const forSale = ref(saleOnly)
    const isFiltersOpen = ref(false)
    const visibleColumnIds = ref(defaultVisibleColumnIds(saleOnly))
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
      return filterOptions.value.rentalPoints.map(point => ({
        label: point.label,
        value: point.id
      }))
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

    function toggleRentalPoint(id: string) {
      rentPointUUIDs.value = rentPointUUIDs.value.includes(id)
        ? rentPointUUIDs.value.filter(pointId => pointId !== id)
        : [...rentPointUUIDs.value, id]
      page.value = DEFAULT_PAGE
    }

    function setForRent(value: boolean) {
      if (saleOnly) {
        return
      }

      forRent.value = value
      page.value = DEFAULT_PAGE
    }

    function setForSale(value: boolean) {
      if (saleOnly) {
        return
      }

      forSale.value = value
      page.value = DEFAULT_PAGE
    }

    function toggleColumn(id: string) {
      visibleColumnIds.value = visibleColumnIds.value.includes(id)
        ? visibleColumnIds.value.filter(columnId => columnId !== id)
        : [...visibleColumnIds.value, id]
    }

    const sortingModel = computed<SortingState>({
      get: () => mapSortByToSortingState(sortBy.value),
      set: (value) => {
        sortBy.value = mapSortingStateToSortBy(value)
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
        rentPointUUIDs: rentPointUUIDs.value,
        forRent: forRent.value,
        forSale: forSale.value,
        sortBy: sortBy.value
      }
    }))

    const hasHiddenColumns = computed(() => {
      const defaultColumnIds = defaultVisibleColumnIds(saleOnly)

      return defaultColumnIds.length !== visibleColumnIds.value.length
        || defaultColumnIds.some(columnId => !visibleColumnIds.value.includes(columnId))
    })

    const hasActiveFilters = computed(() => {
      return Boolean(
        debouncedSearchQuery.value
        || categoryUUID.value
        || subcategoryUUID.value
        || rentPointUUIDs.value.length
        || (!saleOnly && forRent.value)
        || (!saleOnly && forSale.value)
        || hasHiddenColumns.value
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

      const nextRentPointUUIDs = rentPointUUIDs.value.filter((id) => {
        return filterOptions.value.rentalPoints.some(point => point.id === id)
      })
      const rentalPointsChanged = nextRentPointUUIDs.length !== rentPointUUIDs.value.length
        || nextRentPointUUIDs.some((id, index) => id !== rentPointUUIDs.value[index])

      if (rentalPointsChanged) {
        rentPointUUIDs.value = nextRentPointUUIDs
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
      rentPointUUIDs.value = []
      forRent.value = false
      forSale.value = saleOnly
      visibleColumnIds.value = defaultVisibleColumnIds(saleOnly)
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
      rentPointUUIDs,
      forRent,
      forSale,
      isFiltersOpen,
      visibleColumnIds,
      categoryModel,
      subcategoryModel,
      sortingModel,
      pageSizeModel,
      updateFilterOptions,
      toggleRentalPoint,
      setForRent,
      setForSale,
      toggleColumn,
      applySearchQuery,
      setPage,
      syncPageWithinBounds,
      resetFilters,
      dispose
    }
  })
}

export const useAdminProductsTableStore = createAdminProductsTableStore('admin-products-table')
export const useAdminSaleProductsTableStore = createAdminProductsTableStore('admin-sale-products-table', true)
