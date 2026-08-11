export interface CartResponseItem {
  id: string
  name: string
  SKU: string
  photo: string | null
  dailyPrice: number
  deposit: number
  amount: number
  rentalDays: number
  totalPrice: number
  totalDeposit: number
  availableQuantity: number
  isAvailable: boolean
}

export interface CartResponseSummary {
  totalAmount: number
  totalPrice: number
  totalDeposit: number
  rentalDays: number
}

export interface CartResponse {
  items: CartResponseItem[]
  summary: CartResponseSummary
  missingProductIds: string[]
}
