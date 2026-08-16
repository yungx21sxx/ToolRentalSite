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

export interface ProductTableFetchDto {
  page: number
  pageSize: number
  search: string | null
  filters: {
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
    sortBy: AdminProductsSortBy
  }
}
