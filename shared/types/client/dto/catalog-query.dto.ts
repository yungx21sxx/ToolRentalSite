import type { OrderType, SortByOption } from '#shared/types/client/dto/catalog-fetch.dto'

export interface CatalogQueryDto {
  orderType?: OrderType
  rentalPointId?: string | null
  startDate?: string | null
  endDate?: string | null
  page?: number
  sortBy?: SortByOption
}
