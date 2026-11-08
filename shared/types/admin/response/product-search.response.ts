export interface AdminProductSearchItemResponse {
  uuid: string
  name: string
  SKU: string
  dailyPrice: number
  deposit: number
  salePrice: number
  saleStock: number
  rentPointName: string
  subcategoryName: string | null
  photoURL: string | null
}

export interface AdminProductSearchResponse {
  items: AdminProductSearchItemResponse[]
}
