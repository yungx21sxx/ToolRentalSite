import type { BookingStatus } from '#shared/enums/bookings'

export interface BookingsTableFetchDto {
  page: number
  pageSize: number
  filters: {
    startDate: string | null
    endDate: string | null
    status: BookingStatus | null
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
