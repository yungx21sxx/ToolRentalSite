export type LkOrderStatus = 'SiteRequest' | 'InProgress' | 'Booked' | 'Cancelled' | 'Closed' | 'Overdue'
export type LkOrderType = 'Delivery' | 'SelfPickup'

export interface LkOrderItemResponse {
  productId: string
  name: string
  SKU: string
  photo: string | null
  quantity: number
  dailyPrice: number
  deposit: number
  totalPrice: number
  totalDeposit: number
}

export interface LkOrderPickupPointResponse {
  id: string
  address: string
  phone: string | null
}

export interface LkOrderExtraServiceResponse {
  name: string
  price: number
}

export interface LkOrderResponse {
  id: string
  status: LkOrderStatus
  type: LkOrderType
  createdAt: string
  startDate: string
  endDate: string
  rentalDays: number
  totalAmount: number
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  totalDeposit: number
  comment: string | null
  deliveryAddress: string | null
  pickupPoint: LkOrderPickupPointResponse
  items: LkOrderItemResponse[]
  extraServices: LkOrderExtraServiceResponse[]
}

export interface LkOrdersResponse {
  items: LkOrderResponse[]
}
