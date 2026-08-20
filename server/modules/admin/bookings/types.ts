import type { BookingStatus } from '#shared/enums/bookings'
import type { BookingsProductTableFetchDTO, BookingsTableFetchDto, BookingTypeFilter } from '#shared/types/admin/dto/bookings-table-fetch.dto'

export interface NormalizedBookingsTableFilters {
  startDate: string | null
  endDate: string | null
  status: BookingStatus | null
  type: BookingTypeFilter | null
  categoryUUID: string | null
  subcategoryUUID: string | null
  rentPointUUID: string | null
}

export interface NormalizedBookingsTableFetchDto extends Omit<BookingsTableFetchDto, 'filters'> {
  filters: NormalizedBookingsTableFilters
}

export interface NormalizedBookingsProductTableFilters {
  startDate: string | null
  endDate: string | null
  status: BookingStatus | null
  rentPointUUID: string | null
}

export interface NormalizedBookingsProductTableFetchDto extends Omit<BookingsProductTableFetchDTO, 'filters'> {
  productUUID: string
  filters: NormalizedBookingsProductTableFilters
}
