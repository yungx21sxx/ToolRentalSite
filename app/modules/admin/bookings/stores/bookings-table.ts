import type { BookingStatus } from '#shared/enums/bookings'
import type { BookingsTableFetchDto } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminBookingTableFiltersResponse } from '#shared/types/admin/response/booking-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '../constants/booking-table'

export const useAdminBookingsTableStore = defineStore('admin-bookings-table', () => {
  const page = ref(DEFAULT_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const startDate = ref<string | null>(null)
  const endDate = ref<string | null>(null)
  const statusFilter = ref<BookingStatus | null>(null)
  const categoryUUID = ref<string | null>(null)
  const subcategoryUUID = ref<string | null>(null)
  const rentPointUUID = ref<string | null>(null)

  const filterOptions = ref<AdminBookingTableFiltersResponse>({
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
        ? value as BookingStatus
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

  const requestBody = computed<BookingsTableFetchDto>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    filters: {
      startDate: startDate.value,
      endDate: endDate.value,
      status: statusFilter.value,
      categoryUUID: categoryUUID.value,
      subcategoryUUID: subcategoryUUID.value,
      rentPointUUID: rentPointUUID.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      startDate.value
      || endDate.value
      || statusFilter.value
      || categoryUUID.value
      || subcategoryUUID.value
      || rentPointUUID.value
      || pageSize.value !== DEFAULT_PAGE_SIZE
    )
  })

  function updateFilterOptions(options: AdminBookingTableFiltersResponse) {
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

  function resetFilters() {
    startDate.value = null
    endDate.value = null
    statusFilter.value = null
    categoryUUID.value = null
    subcategoryUUID.value = null
    rentPointUUID.value = null
    pageSize.value = DEFAULT_PAGE_SIZE
    page.value = DEFAULT_PAGE
  }

  function dispose() {
  }

  return {
    page,
    startDate,
    endDate,
    requestBody,
    hasActiveFilters,
    categoryOptions,
    subcategoryOptions,
    rentalPointOptions,
    statusModel,
    categoryModel,
    subcategoryModel,
    rentalPointModel,
    pageSizeModel,
    setStartDate,
    setEndDate,
    updateFilterOptions,
    setPage,
    syncPageWithinBounds,
    resetFilters,
    dispose
  }
})
