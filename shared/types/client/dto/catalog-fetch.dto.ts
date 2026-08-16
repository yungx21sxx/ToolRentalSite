export type SortByOption = 'default' | 'price-asc' | 'price-desc' | 'alphabet-asc' | 'alphabet-desc'

export interface CatalogFetchDto {
  category?: string | null
  subcategory?: string | null
  rentalPointId?: string | null
  startDate?: string | null
  endDate?: string | null
  page?: number
  sortBy?: SortByOption
}
