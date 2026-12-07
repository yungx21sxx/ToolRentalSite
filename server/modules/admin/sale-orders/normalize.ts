import type {
  SaleOrderClientSearchType,
  SaleOrderProductSearchType,
  SaleOrdersTableFetchDto,
  SaleOrdersTableSortDirection,
  SaleOrdersTableSortField,
  SaleOrdersTableSortingItemDto,
  SaleOrderTypeFilter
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
const allowedTypes = new Set<SaleOrderTypeFilter>(['Delivery', 'SelfPickup'])
const allowedProductSearchTypes = new Set<SaleOrderProductSearchType>(['name', 'sku'])
const allowedClientSearchTypes = new Set<SaleOrderClientSearchType>(['full-name', 'phone'])
const allowedSortingFields = new Set<SaleOrdersTableSortField>(['createdAt', 'saleTotalCost'])
const allowedSortingDirections = new Set<SaleOrdersTableSortDirection>(['asc', 'desc'])

export interface NormalizedSaleOrdersTableSearch<TType extends string> {
  type: TType
  query: string
}

export interface NormalizedSaleOrdersTableFetchDto {
  page: number
  pageSize: number
  sorting: SaleOrdersTableSortingItemDto[]
  productSearch: NormalizedSaleOrdersTableSearch<SaleOrderProductSearchType> | null
  clientSearch: NormalizedSaleOrdersTableSearch<SaleOrderClientSearchType> | null
  filters: {
    startDate: string | null
    endDate: string | null
    status: SaleOrderStatus | null
    type: SaleOrderTypeFilter | null
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
  }
}

function cloneDefaultSorting(): SaleOrdersTableSortingItemDto[] {
  return DEFAULT_SALE_ORDERS_TABLE_SORTING.map(item => ({ ...item }))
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

function normalizeType(value: SaleOrderTypeFilter | null | undefined) {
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
  sorting: SaleOrdersTableFetchDto['sorting'] | null | undefined
): SaleOrdersTableSortingItemDto[] {
  if (!Array.isArray(sorting) || !sorting.length) {
    return cloneDefaultSorting()
  }

  const normalizedSorting: SaleOrdersTableSortingItemDto[] = []
  const uniqueFields = new Set<SaleOrdersTableSortField>()

  for (const item of sorting) {
    if (!allowedSortingFields.has(item?.field)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное поле сортировки продаж.'
      })
    }

    if (!allowedSortingDirections.has(item?.direction)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное направление сортировки продаж.'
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

export function normalizeSaleOrdersTableFetchDto(
  dto: Partial<SaleOrdersTableFetchDto> | null | undefined
): NormalizedSaleOrdersTableFetchDto {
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
