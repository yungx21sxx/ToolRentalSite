export interface ShopCartResponseItem {
  id: string
  name: string
  SKU: string
  photo: string | null
  salePrice: number
  amount: number
  totalPrice: number
  saleStock: number
  isAvailable: boolean
}

export interface ShopCartResponseSummary {
  totalAmount: number
  totalPrice: number
}

export interface ShopCartResponse {
  items: ShopCartResponseItem[]
  summary: ShopCartResponseSummary
  missingProductIds: string[]
}
