import type { LocationQuery, LocationQueryRaw, LocationQueryValue } from 'vue-router'
import { DEFAULT_RENTAL_POINT_ID } from '#shared/config/rental-points'

export interface ProductBookingQuery {
  startDate: string | null
  endDate: string | null
  amount: number
  rentalPointId: string | null
}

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

export function createDefaultProductBookingQuery(): ProductBookingQuery {
  return {
    startDate: null,
    endDate: null,
    amount: 1,
    rentalPointId: DEFAULT_RENTAL_POINT_ID
  }
}

export function normalizeProductBookingQuery(
  query?: Partial<ProductBookingQuery>
): ProductBookingQuery {
  return {
    ...createDefaultProductBookingQuery(),
    ...query,
    startDate: query?.startDate ?? null,
    endDate: query?.endDate ?? null,
    amount: query?.amount && query.amount > 0 ? Math.floor(query.amount) : 1,
    rentalPointId: query?.rentalPointId?.trim() || DEFAULT_RENTAL_POINT_ID
  }
}

export function buildProductBookingQueryFromRoute(query: LocationQuery): ProductBookingQuery {
  return normalizeProductBookingQuery({
    startDate: getQueryValue(query.startDate),
    endDate: getQueryValue(query.endDate),
    amount: parsePositiveInteger(getQueryValue(query.amount), 1),
    rentalPointId: getQueryValue(query.rentalPointId)
  })
}

export function buildProductRouteQueryFromBookingQuery(
  query: ProductBookingQuery
): LocationQueryRaw {
  return {
    startDate: query.startDate ?? undefined,
    endDate: query.endDate ?? undefined,
    amount: query.amount > 1 ? query.amount : undefined,
    rentalPointId: query.rentalPointId ?? undefined
  }
}
