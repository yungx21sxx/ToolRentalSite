import type { BookingStatus } from '#shared/enums/bookings'
import type {
  BookingClientSearchType,
  BookingProductSearchType,
  BookingsProductTableFetchDTO,
  BookingsTableFetchDto,
  BookingTypeFilter
} from '#shared/types/admin/dto/bookings-table-fetch.dto'

export interface NormalizedBookingsTableFilters {
  startDate: string | null
  endDate: string | null
  status: BookingStatus | null
  type: BookingTypeFilter | null
  categoryUUID: string | null
  subcategoryUUID: string | null
  rentPointUUID: string | null
}

export interface NormalizedBookingsTableSearch<TType extends string> {
  type: TType
  query: string
}

export interface NormalizedBookingsTableFetchDto extends Omit<BookingsTableFetchDto, 'filters' | 'productSearch' | 'clientSearch'> {
  filters: NormalizedBookingsTableFilters
  productSearch: NormalizedBookingsTableSearch<BookingProductSearchType> | null
  clientSearch: NormalizedBookingsTableSearch<BookingClientSearchType> | null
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
