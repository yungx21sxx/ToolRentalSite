export interface AdminProductSalePoint {
  rentalPointId: string
  label: string
  saleStock: number
}

export interface AdminProductSearchItemResponse {
  uuid: string
  name: string
  SKU: string
  dailyPrice: number
  deposit: number
  salePrice: number
  saleStock: number
  salePoints: AdminProductSalePoint[]
  rentPointName: string
  subcategoryName: string | null
  photoURL: string | null
  availableQuantity: number
}

export interface AdminProductSearchResponse {
  items: AdminProductSearchItemResponse[]
}
