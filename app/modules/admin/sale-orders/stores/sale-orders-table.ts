import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type {
  SaleOrdersTableFetchDto,
  SaleOrdersTableSortingItemDto
} from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import type { AdminSaleOrderTableFiltersResponse } from '#shared/types/admin/response/sale-order-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { DEFAULT_SALE_ORDERS_TABLE_SORTING } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '../constants/sale-order-table'

interface SortingStateItem {
  id: 'createdAt'
  desc: boolean
}

export const useAdminSaleOrdersTableStore = defineStore('admin-sale-orders-table', () => {
  const page = ref(DEFAULT_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const sorting = ref<SaleOrdersTableSortingItemDto[]>(
    DEFAULT_SALE_ORDERS_TABLE_SORTING.map(item => ({ ...item }))
  )
  const statusFilter = ref<SaleOrderStatus | null>(null)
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

  const sortingModel = computed<SortingStateItem[]>({
    get: () => sorting.value.map(item => ({
      id: item.field,
      desc: item.direction === 'desc'
    })),
    set: (value) => {
      const item = value[0]

      sorting.value = item?.id === 'createdAt'
        ? [{ field: 'createdAt', direction: item.desc ? 'desc' : 'asc' }]
        : DEFAULT_SALE_ORDERS_TABLE_SORTING.map(entry => ({ ...entry }))
      page.value = DEFAULT_PAGE
    }
  })

  const requestBody = computed<SaleOrdersTableFetchDto>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    sorting: sorting.value,
    filters: {
      status: statusFilter.value,
      categoryUUID: categoryUUID.value,
      subcategoryUUID: subcategoryUUID.value,
      rentPointUUID: rentPointUUID.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      statusFilter.value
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

  function setPage(nextPage: number) {
    page.value = Math.max(DEFAULT_PAGE, nextPage)
  }

  function syncPageWithinBounds(pageCount: number) {
    page.value = Math.min(page.value, Math.max(DEFAULT_PAGE, pageCount))
  }

  function resetFilters() {
    statusFilter.value = null
    categoryUUID.value = null
    subcategoryUUID.value = null
    rentPointUUID.value = null
    pageSize.value = DEFAULT_PAGE_SIZE
    page.value = DEFAULT_PAGE
  }

  return {
    page,
    requestBody,
    hasActiveFilters,
    categoryOptions,
    subcategoryOptions,
    rentalPointOptions,
    sortingModel,
    statusModel,
    categoryModel,
    subcategoryModel,
    rentalPointModel,
    pageSizeModel,
    updateFilterOptions,
    setPage,
    syncPageWithinBounds,
    resetFilters
  }
})
