export type AdminProductsSortBy
  = | 'default'
    | 'createdAt-asc'
    | 'price-asc'
    | 'price-desc'
    | 'alphabet-asc'
    | 'alphabet-desc'
    | 'bookings-asc'
    | 'bookings-desc'
    | 'profit-asc'
    | 'profit-desc'
    | 'sale-price-asc'
    | 'sale-price-desc'
    | 'sale-stock-asc'
    | 'sale-stock-desc'
    | 'purchase-price-asc'
    | 'purchase-price-desc'

export interface ProductTableFetchDto {
  page: number
  pageSize: number
  search: string | null
  filters: {
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUIDs: string[]
    forRent: boolean
    forSale: boolean
    sortBy: AdminProductsSortBy
  }
}
