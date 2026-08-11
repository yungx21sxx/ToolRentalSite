import type { BookingStatus } from '#shared/enums/bookings'
import type { BookingsProductTableFetchDTO } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminProductBookingTableFiltersResponse } from '#shared/types/admin/response/booking-table.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  DEFAULT_PRODUCT_BOOKINGS_PAGE,
  DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE
} from '../constants/product-booking-table'

export const useAdminProductBookingsTableStore = defineStore('admin-product-bookings-table', () => {
  const productUUID = ref('')
  const page = ref(DEFAULT_PRODUCT_BOOKINGS_PAGE)
  const pageSize = ref(DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE)
  const startDate = ref<string | null>(null)
  const endDate = ref<string | null>(null)
  const statusFilter = ref<BookingStatus | null>(null)
  const rentPointUUID = ref<string | null>(null)

  const filterOptions = ref<AdminProductBookingTableFiltersResponse>({
    rentalPoints: []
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
      page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
    }
  })

  const rentalPointModel = computed({
    get: () => rentPointUUID.value ?? 'all',
    set: (value: string | number | null) => {
      rentPointUUID.value = typeof value === 'string' && value !== 'all' ? value : null
      page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
    }
  })

  const pageSizeModel = computed({
    get: () => pageSize.value,
    set: (value: string | number | null) => {
      pageSize.value = typeof value === 'number' ? value : DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE
      page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
    }
  })

  const requestBody = computed<BookingsProductTableFetchDTO>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    productUUID: productUUID.value,
    filters: {
      startDate: startDate.value,
      endDate: endDate.value,
      status: statusFilter.value,
      rentPointUUID: rentPointUUID.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      startDate.value
      || endDate.value
      || statusFilter.value
      || rentPointUUID.value
      || pageSize.value !== DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE
    )
  })

  function setProductUUID(value: string) {
    if (productUUID.value === value) {
      return
    }

    productUUID.value = value
    page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
  }

  function updateFilterOptions(options: AdminProductBookingTableFiltersResponse) {
    filterOptions.value = options

    const rentalPointStillExists = filterOptions.value.rentalPoints.some(
      point => point.id === rentPointUUID.value
    )

    if (!rentalPointStillExists) {
      rentPointUUID.value = null
    }
  }

  function setStartDate(value: string | null) {
    startDate.value = value || null
    page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
  }

  function setEndDate(value: string | null) {
    endDate.value = value || null
    page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
  }

  function setPage(nextPage: number) {
    page.value = Math.max(DEFAULT_PRODUCT_BOOKINGS_PAGE, nextPage)
  }

  function syncPageWithinBounds(pageCount: number) {
    page.value = Math.min(page.value, Math.max(DEFAULT_PRODUCT_BOOKINGS_PAGE, pageCount))
  }

  function resetFilters() {
    startDate.value = null
    endDate.value = null
    statusFilter.value = null
    rentPointUUID.value = null
    pageSize.value = DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE
    page.value = DEFAULT_PRODUCT_BOOKINGS_PAGE
  }

  function dispose() {
  }

  return {
    page,
    startDate,
    endDate,
    requestBody,
    hasActiveFilters,
    rentalPointOptions,
    statusModel,
    rentalPointModel,
    pageSizeModel,
    setProductUUID,
    setStartDate,
    setEndDate,
    updateFilterOptions,
    setPage,
    syncPageWithinBounds,
    resetFilters,
    dispose
  }
})
