export interface SearchResponseItem {
  id: string
  name: string
  sku: string
  categoryName: string
  photo: string | null
  dailyPrice: number
}

export interface SearchResponse {
  items: SearchResponseItem[]
  page: number
  pageSize: number
  total: number
  hasMore: boolean
}
