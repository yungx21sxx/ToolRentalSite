export type SortByOption = 'default' | 'price-asc' | 'price-desc' | 'alphabet-asc' | 'alphabet-desc'

export type CatalogMode = 'rent' | 'sale'

// доставка/самовывоз
export type OrderType = 'delivery' | 'self-pickup'
export interface CatalogCategoriesFetchDto {
  mode?: CatalogMode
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
