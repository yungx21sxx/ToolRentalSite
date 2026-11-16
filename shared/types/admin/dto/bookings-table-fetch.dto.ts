import type { BookingStatus } from '#shared/enums/bookings'

export type BookingTypeFilter = 'Delivery' | 'SelfPickup'
export type BookingProductSearchType = 'name' | 'sku'
export type BookingClientSearchType = 'full-name' | 'phone'
export type BookingsTableSortField = 'createdAt' | 'startDate' | 'endDate'
export type BookingsTableSortDirection = 'asc' | 'desc'

export interface BookingsTableSortingItemDto {
  field: BookingsTableSortField
  direction: BookingsTableSortDirection
}

export const DEFAULT_BOOKINGS_TABLE_SORTING: BookingsTableSortingItemDto[] = [
  {
    field: 'createdAt',
    direction: 'desc'
  },
  {
    field: 'startDate',
    direction: 'asc'
  },
  {
    field: 'endDate',
    direction: 'asc'
  }
]

export interface BookingsTableSearchDto<TType extends string> {
  type: TType
  query: string
}

export interface BookingsTableFetchDto {
  page: number
  pageSize: number
  sorting: BookingsTableSortingItemDto[]
  productSearch?: BookingsTableSearchDto<BookingProductSearchType> | null
  clientSearch?: BookingsTableSearchDto<BookingClientSearchType> | null
  filters: {
    startDate: string | null
    endDate: string | null
    status: BookingStatus | null
    type: BookingTypeFilter | null
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
  }
}

export interface BookingsProductTableFetchDTO {
  page: number
  pageSize: number
  productUUID: string
  filters: {
    startDate: string | null
    endDate: string | null
    status: BookingStatus | null
    rentPointUUID: string | null
  }
}
