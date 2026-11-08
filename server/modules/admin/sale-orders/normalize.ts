import type {
  SaleOrdersTableFetchDto,
  SaleOrdersTableSortDirection,
  SaleOrdersTableSortingItemDto
} from '#shared/types/admin/dto/sale-orders-table-fetch.dto'

import { SaleOrderStatus } from '#shared/enums/sale-orders'
import { DEFAULT_SALE_ORDERS_TABLE_SORTING } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const allowedStatuses = new Set<SaleOrderStatus>([
  SaleOrderStatus.SiteRequest,
  SaleOrderStatus.Sold
])

const allowedSortingDirections = new Set<SaleOrdersTableSortDirection>(['asc', 'desc'])

export interface NormalizedSaleOrdersTableFetchDto {
  page: number
  pageSize: number
  sorting: SaleOrdersTableSortingItemDto[]
  filters: {
    status: SaleOrderStatus | null
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
  }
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
  return value?.trim() || null
}

function normalizeStatus(value: SaleOrderStatus | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedStatuses.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр статуса продажи.'
    })
  }

  return value
}

function normalizeSorting(
  sorting: SaleOrdersTableFetchDto['sorting'] | null | undefined
): SaleOrdersTableSortingItemDto[] {
  const item = sorting?.[0]

  if (!item || item.field !== 'createdAt' || !allowedSortingDirections.has(item.direction)) {
    return DEFAULT_SALE_ORDERS_TABLE_SORTING.map(entry => ({ ...entry }))
  }

  return [{
    field: 'createdAt',
    direction: item.direction
  }]
}

export function normalizeSaleOrdersTableFetchDto(
  dto: Partial<SaleOrdersTableFetchDto> | null | undefined
): NormalizedSaleOrdersTableFetchDto {
  return {
    page: normalizePositiveInteger(dto?.page, DEFAULT_PAGE),
    pageSize: normalizePositiveInteger(dto?.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    sorting: normalizeSorting(dto?.sorting),
    filters: {
      status: normalizeStatus(dto?.filters?.status),
      categoryUUID: normalizeUuid(dto?.filters?.categoryUUID),
      subcategoryUUID: normalizeUuid(dto?.filters?.subcategoryUUID),
      rentPointUUID: normalizeUuid(dto?.filters?.rentPointUUID)
    }
  }
}
