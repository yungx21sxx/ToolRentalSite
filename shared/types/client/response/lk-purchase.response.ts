export type LkPurchaseStatus = 'SiteRequest' | 'Sold'
export type LkPurchaseType = 'Delivery' | 'SelfPickup'

export interface LkPurchaseItemResponse {
  productId: string
  name: string
  SKU: string
  photo: string | null
  quantity: number
  price: number
  totalPrice: number
}

export interface LkPurchasePickupPointResponse {
  id: string
  label: string
  phone: string | null
}

export interface LkPurchaseExtraServiceResponse {
  name: string
  price: number
}

export interface LkPurchaseResponse {
  id: string
  status: LkPurchaseStatus
  type: LkPurchaseType
  createdAt: string
  totalAmount: number
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  deliveryCost: number
  comment: string | null
  deliveryAddress: string | null
  pickupPoint: LkPurchasePickupPointResponse
  items: LkPurchaseItemResponse[]
  extraServices: LkPurchaseExtraServiceResponse[]
}

export interface LkPurchasesResponse {
  items: LkPurchaseResponse[]
}
