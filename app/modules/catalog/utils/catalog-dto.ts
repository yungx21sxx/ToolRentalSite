import type { LocationQuery, LocationQueryRaw, LocationQueryValue } from 'vue-router'
import type { CatalogFetchDto, CatalogMode, OrderType, SortByOption } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogQueryDto } from '#shared/types/client/dto/catalog-query.dto'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'

const SORT_BY_OPTIONS: SortByOption[] = [
  'default',
  'price-asc',
  'price-desc',
  'alphabet-asc',
  'alphabet-desc'
]

const ORDER_TYPE_OPTIONS: OrderType[] = ['delivery', 'self-pickup']

function getQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? null
  }

  return value ?? null
}

function parsePositiveInteger(value: string | null, fallback: number) {
  if (!value) {
    return fallback
  }

  const parsedValue = Number(value)

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return fallback
  }

  return Math.floor(parsedValue)
}

function parseSortBy(value: string | null): SortByOption {
  if (!value) {
    return 'default'
  }

  if (value === 'popularity-asc' || value === 'popularity-desc') {
    return 'default'
  }

  return SORT_BY_OPTIONS.includes(value as SortByOption)
    ? value as SortByOption
    : 'default'
}

function parseOrderType(value: string | null): OrderType {
  if (!value) {
    return 'self-pickup'
  }

  return ORDER_TYPE_OPTIONS.includes(value as OrderType)
    ? value as OrderType
    : 'self-pickup'
}

export function buildCatalogRentalPointIdFromRoute(query: LocationQuery) {
  return getQueryValue(query.rentalPointId)
}

export function createDefaultCatalogFilters(): CatalogFilters {
  return {
    orderType: 'self-pickup',
    category: null,
    subcategory: null,
    startDate: null,
    endDate: null,
    sortBy: 'default'
  }
}

export function normalizeCatalogFilters(filters?: Partial<CatalogFilters>): CatalogFilters {
  return {
    ...createDefaultCatalogFilters(),
    ...filters,
    orderType: filters?.orderType ?? 'self-pickup',
    category: filters?.category?.trim() || null,
    subcategory: filters?.subcategory?.trim() || null,
    startDate: filters?.startDate ?? null,
    endDate: filters?.endDate ?? null,
    sortBy: filters?.sortBy ?? 'default'
  }
}

export function buildCatalogFiltersFromRoute(
  query: LocationQuery,
  params: {
    categorySlug?: string
    subcategorySlug?: string
  }
): CatalogFilters {
  return normalizeCatalogFilters({
    orderType: parseOrderType(getQueryValue(query.orderType)),
    category: params.categorySlug ?? null,
    subcategory: params.subcategorySlug ?? null,
    startDate: getQueryValue(query.startDate),
    endDate: getQueryValue(query.endDate),
    sortBy: parseSortBy(getQueryValue(query.sortBy))
  })
}

export function buildCatalogPageFromRoute(query: LocationQuery) {
  return parsePositiveInteger(getQueryValue(query.page), 1)
}

export function isShopCatalogPath(path: string) {
  return path === '/shop/catalog' || path.startsWith('/shop/catalog/')
}

export function catalogModeFromPath(path: string): CatalogMode {
  return isShopCatalogPath(path) ? 'sale' : 'rent'
}

export function buildCatalogPath(
  categorySlug?: string | null,
  subcategorySlug?: string | null,
  mode: CatalogMode = 'rent'
) {
  const prefix = mode === 'sale' ? '/shop/catalog' : '/catalog'

  if (categorySlug && subcategorySlug) {
    return `${prefix}/${categorySlug}/${subcategorySlug}`
  }

  if (categorySlug) {
    return `${prefix}/${categorySlug}`
  }

  return prefix
}

export function buildCatalogQueryFromFilters(
  filters: CatalogFilters,
  page = 1,
  rentalPointId: string | null = null
): CatalogQueryDto {
  return {
    orderType: filters.orderType ?? 'self-pickup',
    rentalPointId: filters.orderType === 'self-pickup' ? rentalPointId : null,
    startDate: filters.startDate ?? null,
    endDate: filters.endDate ?? null,
    page,
    sortBy: filters.sortBy ?? 'default'
  }
}

export function buildCatalogRouteQueryFromFilters(
  filters: CatalogFilters,
  page = 1,
  rentalPointId: string | null = null,
  mode: CatalogMode = 'rent'
): LocationQueryRaw {
  const query = buildCatalogQueryFromFilters(filters, page, rentalPointId)

  if (mode === 'sale') {
    return {
      page: query.page && query.page > 1 ? query.page : undefined,
      sortBy: query.sortBy && query.sortBy !== 'default' ? query.sortBy : undefined
    }
  }

  return {
    orderType: query.orderType && query.orderType !== 'self-pickup' ? query.orderType : undefined,
    rentalPointId: query.rentalPointId ?? undefined,
    startDate: query.startDate ?? undefined,
    endDate: query.endDate ?? undefined,
    page: query.page && query.page > 1 ? query.page : undefined,
    sortBy: query.sortBy && query.sortBy !== 'default' ? query.sortBy : undefined
  }
}

export function buildCatalogDtoFromFilters(
  filters: CatalogFilters,
  page = 1,
  rentalPointId: string | null = null,
  mode: CatalogMode = 'rent'
): CatalogFetchDto {
  const query = buildCatalogQueryFromFilters(filters, page, mode === 'sale' ? null : rentalPointId)

  return {
    mode,
    orderType: filters.orderType ?? 'self-pickup',
    ...query,
    rentalPointId: mode === 'sale' ? null : query.rentalPointId,
    startDate: mode === 'sale' ? null : query.startDate,
    endDate: mode === 'sale' ? null : query.endDate,
    category: filters.category,
    subcategory: filters.subcategory
  }
}

export function isSameCatalogFilters(left: CatalogFilters, right: CatalogFilters) {
  return left.orderType === right.orderType
    && left.category === right.category
    && left.subcategory === right.subcategory
    && left.startDate === right.startDate
    && left.endDate === right.endDate
    && left.sortBy === right.sortBy
}

export interface CatalogStateSnapshot {
  mode: CatalogMode
  filters: CatalogFilters
  page: number
  rentalPointId: string | null
}

export interface CatalogRouteParams {
  categorySlug?: string | string[]
  subcategorySlug?: string | string[]
}

export function normalizeCatalogPage(value: number) {
  if (!Number.isFinite(value) || value <= 0) {
    return 1
  }

  return Math.floor(value)
}

export function isSameCatalogState(left: CatalogStateSnapshot | null, right: CatalogStateSnapshot) {
  if (!left) {
    return false
  }

  return left.mode === right.mode
    && isSameCatalogFilters(left.filters, right.filters)
    && left.page === right.page
    && left.rentalPointId === right.rentalPointId
}

function routeParam(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : undefined
}

export function buildCatalogStateFromRoute(
  path: string,
  query: LocationQuery,
  params: CatalogRouteParams
): CatalogStateSnapshot {
  const mode = catalogModeFromPath(path)
  const routeFilters = buildCatalogFiltersFromRoute(query, {
    categorySlug: routeParam(params.categorySlug),
    subcategorySlug: routeParam(params.subcategorySlug)
  })

  return {
    mode,
    filters: mode === 'sale'
      ? {
          ...routeFilters,
          orderType: 'self-pickup',
          startDate: null,
          endDate: null
        }
      : routeFilters,
    page: 1,
    rentalPointId: mode === 'sale' ? null : buildCatalogRentalPointIdFromRoute(query)
  }
}
