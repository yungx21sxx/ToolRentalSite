export interface CatalogProductResponseItem {
  id: string
  name: string
  slug: string | null
  SKU: string
  photo: string | null
  dailyPrice: number
  totalPrice: number
  rentalDays: number
  isAvailable: boolean
}

export interface SimilarProductsResponse {
  items: CatalogProductResponseItem[]
  totalCount: number
}

export interface CatalogResponse {
  items: CatalogProductResponseItem[]
  page: number
  pageSize: number
  total: number
  hasMore: boolean
}
