export type LkOrderStatus = 'Pending' | 'Confirmed' | 'Active' | 'Cancelled' | 'Completed' | 'Overdue'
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

export interface LkOrderResponse {
  id: string
  status: LkOrderStatus
  type: LkOrderType
  createdAt: string
  startDate: string
  endDate: string
  rentalDays: number
  totalAmount: number
  totalCost: number
  totalDeposit: number
  comment: string | null
  deliveryAddress: string | null
  pickupPoint: LkOrderPickupPointResponse
  items: LkOrderItemResponse[]
}

export interface LkOrdersResponse {
  items: LkOrderResponse[]
}
