export type SortByOption = 'default' | 'price-asc' | 'price-desc' | 'alphabet-asc' | 'alphabet-desc'

// доставка/самовывоз
export type OrderType = 'delivery' | 'self-pickup'
export interface CatalogCategoriesFetchDto {
  orderType: OrderType
  rentalPointId?: string | null
}

export interface CatalogFetchDto extends CatalogCategoriesFetchDto {
  category?: string | null
  subcategory?: string | null
  startDate?: string | null
  endDate?: string | null
  page?: number
  sortBy?: SortByOption
}
