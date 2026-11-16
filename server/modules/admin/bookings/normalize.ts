import type {
  NormalizedBookingsProductTableFetchDto,
  NormalizedBookingsTableFetchDto
} from '#server/modules/admin/bookings/types'
import type {
  BookingClientSearchType,
  BookingProductSearchType,
  BookingsProductTableFetchDTO,
  BookingsTableFetchDto,
  BookingsTableSortDirection,
  BookingsTableSortField,
  BookingsTableSortingItemDto,
  BookingTypeFilter
} from '#shared/types/admin/dto/bookings-table-fetch.dto'

import { BookingStatus } from '#shared/enums/bookings'
import { DEFAULT_BOOKINGS_TABLE_SORTING } from '#shared/types/admin/dto/bookings-table-fetch.dto'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const allowedStatuses = new Set<BookingStatus>([
  BookingStatus.SiteRequest,
  BookingStatus.InProgress,
  BookingStatus.Booked,
  BookingStatus.Cancelled,
  BookingStatus.Closed,
  BookingStatus.Overdue
])
const allowedTypes = new Set<BookingTypeFilter>(['Delivery', 'SelfPickup'])
const allowedProductSearchTypes = new Set<BookingProductSearchType>(['name', 'sku'])
const allowedClientSearchTypes = new Set<BookingClientSearchType>(['full-name', 'phone'])
const allowedSortingFields = new Set<BookingsTableSortField>(
  DEFAULT_BOOKINGS_TABLE_SORTING.map(item => item.field)
)
const allowedSortingDirections = new Set<BookingsTableSortDirection>(['asc', 'desc'])

function cloneDefaultSorting(): BookingsTableSortingItemDto[] {
  return DEFAULT_BOOKINGS_TABLE_SORTING.map(item => ({ ...item }))
}

function normalizePositiveInteger(
  value: number | null | undefined,
  fallback: number,
  minimum = 1,
  maximum = Number.POSITIVE_INFINITY
) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    return fallback
  }

  return Math.min(maximum, Math.max(minimum, Math.floor(value)))
}

function normalizeUuid(value: string | null | undefined) {
  const normalizedValue = value?.trim()

  return normalizedValue || null
}

function normalizeStatus(value: BookingStatus | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedStatuses.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр статуса брони.'
    })
  }

  return value
}

function normalizeType(value: BookingTypeFilter | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedTypes.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр типа заказа.'
    })
  }

  return value
}

function normalizeDate(value: string | null | undefined, label: string) {
  const normalizedValue = value?.trim()

  if (!normalizedValue) {
    return null
  }

  const parsedDate = new Date(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return normalizedValue
}

function normalizeSearch<TType extends string>(
  search: { type?: TType, query?: string } | null | undefined,
  allowedTypes: Set<TType>,
  label: string
) {
  const query = search?.query?.trim()

  if (!query) {
    return null
  }

  if (!search?.type || !allowedTypes.has(search.type)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Указан некорректный тип поиска ${label}.`
    })
  }

  return {
    type: search.type,
    query
  }
}

function normalizeSorting(
  sorting: BookingsTableFetchDto['sorting'] | null | undefined
): BookingsTableSortingItemDto[] {
  if (!Array.isArray(sorting) || !sorting.length) {
    return cloneDefaultSorting()
  }

  const normalizedSorting: BookingsTableSortingItemDto[] = []
  const uniqueFields = new Set<BookingsTableSortField>()

  for (const item of sorting) {
    if (!allowedSortingFields.has(item?.field)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное поле сортировки броней.'
      })
    }

    if (!allowedSortingDirections.has(item?.direction)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное направление сортировки броней.'
      })
    }

    if (uniqueFields.has(item.field)) {
      continue
    }

    uniqueFields.add(item.field)
    normalizedSorting.push({
      field: item.field,
      direction: item.direction
    })
  }

  return normalizedSorting.length ? normalizedSorting : cloneDefaultSorting()
}

export function normalizeBookingsTableFetchDto(
  dto: BookingsTableFetchDto
): NormalizedBookingsTableFetchDto {
  return {
    page: normalizePositiveInteger(dto?.page, DEFAULT_PAGE),
    pageSize: normalizePositiveInteger(dto?.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    sorting: normalizeSorting(dto?.sorting),
    productSearch: normalizeSearch(dto?.productSearch, allowedProductSearchTypes, 'товара'),
    clientSearch: normalizeSearch(dto?.clientSearch, allowedClientSearchTypes, 'клиента'),
    filters: {
      startDate: normalizeDate(dto?.filters?.startDate, 'Дата начала'),
      endDate: normalizeDate(dto?.filters?.endDate, 'Дата окончания'),
      status: normalizeStatus(dto?.filters?.status),
      type: normalizeType(dto?.filters?.type),
      categoryUUID: normalizeUuid(dto?.filters?.categoryUUID),
      subcategoryUUID: normalizeUuid(dto?.filters?.subcategoryUUID),
      rentPointUUID: normalizeUuid(dto?.filters?.rentPointUUID)
    }
  }
}

export function normalizeBookingsProductTableFetchDto(
  dto: BookingsProductTableFetchDTO
): NormalizedBookingsProductTableFetchDto {
  const productUUID = normalizeUuid(dto?.productUUID)

  if (!productUUID) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара.'
    })
  }

  return {
    page: normalizePositiveInteger(dto?.page, DEFAULT_PAGE),
    pageSize: normalizePositiveInteger(dto?.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    productUUID,
    filters: {
      startDate: normalizeDate(dto?.filters?.startDate, 'Дата начала'),
      endDate: normalizeDate(dto?.filters?.endDate, 'Дата окончания'),
      status: normalizeStatus(dto?.filters?.status),
      rentPointUUID: normalizeUuid(dto?.filters?.rentPointUUID)
    }
  }
}
