import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type {
  SaleOrderClientSearchType,
  SaleOrderProductSearchType,
  SaleOrdersTableFetchDto,
  SaleOrdersTableSortField,
  SaleOrdersTableSortingItemDto,
  SaleOrderTypeFilter
} from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import type { AdminSaleOrderTableFiltersResponse } from '#shared/types/admin/response/sale-order-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { DEFAULT_SALE_ORDERS_TABLE_SORTING } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, SEARCH_DEBOUNCE_MS } from '../constants/sale-order-table'

interface SortingStateItem {
  id: SaleOrdersTableSortField
  desc: boolean
}

type SortingState = SortingStateItem[]

const sortableFields = new Set<SaleOrdersTableSortField>(['createdAt', 'saleTotalCost'])

function cloneDefaultSorting(): SaleOrdersTableSortingItemDto[] {
  return DEFAULT_SALE_ORDERS_TABLE_SORTING.map(item => ({ ...item }))
}

function normalizeSortingState(sortingState?: SortingState): SaleOrdersTableSortingItemDto[] {
  const nextSorting = sortingState?.reduce<SaleOrdersTableSortingItemDto[]>((acc, item) => {
    if (!sortableFields.has(item.id)) {
      return acc
    }

    acc.push({
      field: item.id,
      direction: item.desc ? 'desc' : 'asc'
    })

    return acc
  }, []) ?? []

  return nextSorting.length ? nextSorting : cloneDefaultSorting()
}

export const useAdminSaleOrdersTableStore = defineStore('admin-sale-orders-table', () => {
  const page = ref(DEFAULT_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const sorting = ref<SaleOrdersTableSortingItemDto[]>(cloneDefaultSorting())
  const startDate = ref<string | null>(null)
  const endDate = ref<string | null>(null)
  const isFiltersOpen = ref(false)
  const productSearchType = ref<SaleOrderProductSearchType>('name')
  const rawProductSearchQuery = ref('')
  const debouncedProductSearchQuery = ref('')
  const clientSearchType = ref<SaleOrderClientSearchType>('full-name')
  const rawClientSearchQuery = ref('')
  const debouncedClientSearchQuery = ref('')
  let productSearchTimeoutId: ReturnType<typeof setTimeout> | null = null
  let clientSearchTimeoutId: ReturnType<typeof setTimeout> | null = null
  const statusFilter = ref<SaleOrderStatus | null>(null)
  const typeFilter = ref<SaleOrderTypeFilter | null>(null)
  const categoryUUID = ref<string | null>(null)
  const subcategoryUUID = ref<string | null>(null)
  const rentPointUUID = ref<string | null>(null)
  const filterOptions = ref<AdminSaleOrderTableFiltersResponse>({
    categories: [],
    rentalPoints: []
  })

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

  const statusModel = computed({
    get: () => statusFilter.value ?? 'all',
    set: (value: string | number | null) => {
      statusFilter.value = typeof value === 'string' && value !== 'all'
        ? value as SaleOrderStatus
        : null
      page.value = DEFAULT_PAGE
    }
  })

  const typeModel = computed({
    get: () => typeFilter.value ?? 'all',
    set: (value: string | number | null) => {
      typeFilter.value = typeof value === 'string' && value !== 'all'
        ? value as SaleOrderTypeFilter
        : null
      page.value = DEFAULT_PAGE
    }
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

  const pageSizeModel = computed({
    get: () => pageSize.value,
    set: (value: string | number | null) => {
      pageSize.value = typeof value === 'number' ? value : DEFAULT_PAGE_SIZE
      page.value = DEFAULT_PAGE
    }
  })

  const sortingModel = computed<SortingState>({
    get: () => sorting.value.map(item => ({
      id: item.field,
      desc: item.direction === 'desc'
    })),
    set: (value) => {
      sorting.value = normalizeSortingState(value)
      page.value = DEFAULT_PAGE
    }
  })

  const requestBody = computed<SaleOrdersTableFetchDto>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    sorting: sorting.value,
    ...(debouncedProductSearchQuery.value
      ? {
          productSearch: {
            type: productSearchType.value,
            query: debouncedProductSearchQuery.value
          }
        }
      : {}),
    ...(debouncedClientSearchQuery.value
      ? {
          clientSearch: {
            type: clientSearchType.value,
            query: debouncedClientSearchQuery.value
          }
        }
      : {}),
    filters: {
      startDate: startDate.value,
      endDate: endDate.value,
      status: statusFilter.value,
      type: typeFilter.value,
      categoryUUID: categoryUUID.value,
      subcategoryUUID: subcategoryUUID.value,
      rentPointUUID: rentPointUUID.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      statusFilter.value
      || typeFilter.value
      || categoryUUID.value
      || subcategoryUUID.value
      || rentPointUUID.value
      || pageSize.value !== DEFAULT_PAGE_SIZE
    )
  })

  function updateFilterOptions(options: AdminSaleOrderTableFiltersResponse) {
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

  function setStartDate(value: string | null) {
    startDate.value = value || null
    page.value = DEFAULT_PAGE
  }

  function setEndDate(value: string | null) {
    endDate.value = value || null
    page.value = DEFAULT_PAGE
  }

  function setPage(nextPage: number) {
    page.value = Math.max(DEFAULT_PAGE, nextPage)
  }

  function syncPageWithinBounds(pageCount: number) {
    page.value = Math.min(page.value, Math.max(DEFAULT_PAGE, pageCount))
  }

  function applyProductSearchQuery(value: string) {
    rawProductSearchQuery.value = value

    if (productSearchTimeoutId) {
      clearTimeout(productSearchTimeoutId)
    }

    productSearchTimeoutId = setTimeout(() => {
      debouncedProductSearchQuery.value = value.trim()
      page.value = DEFAULT_PAGE
    }, SEARCH_DEBOUNCE_MS)
  }

  function setProductSearchType(value: SaleOrderProductSearchType) {
    productSearchType.value = value
    page.value = DEFAULT_PAGE
  }

  function applyClientSearchQuery(value: string) {
    rawClientSearchQuery.value = value

    if (clientSearchTimeoutId) {
      clearTimeout(clientSearchTimeoutId)
    }

    clientSearchTimeoutId = setTimeout(() => {
      debouncedClientSearchQuery.value = value.trim()
      page.value = DEFAULT_PAGE
    }, SEARCH_DEBOUNCE_MS)
  }

  function setClientSearchType(value: SaleOrderClientSearchType) {
    clientSearchType.value = value
    page.value = DEFAULT_PAGE
  }

  function resetFilters() {
    statusFilter.value = null
    typeFilter.value = null
    categoryUUID.value = null
    subcategoryUUID.value = null
    rentPointUUID.value = null
    pageSize.value = DEFAULT_PAGE_SIZE
    page.value = DEFAULT_PAGE
  }

  function dispose() {
    if (productSearchTimeoutId) {
      clearTimeout(productSearchTimeoutId)
      productSearchTimeoutId = null
    }

    if (clientSearchTimeoutId) {
      clearTimeout(clientSearchTimeoutId)
      clientSearchTimeoutId = null
    }
  }

  return {
    page,
    startDate,
    endDate,
    isFiltersOpen,
    productSearchType,
    rawProductSearchQuery,
    clientSearchType,
    rawClientSearchQuery,
    requestBody,
    hasActiveFilters,
    categoryOptions,
    subcategoryOptions,
    rentalPointOptions,
    sortingModel,
    statusModel,
    typeModel,
    categoryModel,
    subcategoryModel,
    rentalPointModel,
    pageSizeModel,
    setStartDate,
    setEndDate,
    applyProductSearchQuery,
    setProductSearchType,
    applyClientSearchQuery,
    setClientSearchType,
    updateFilterOptions,
    setPage,
    syncPageWithinBounds,
    resetFilters,
    dispose
  }
})
