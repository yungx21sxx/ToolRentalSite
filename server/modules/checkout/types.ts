import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type { CheckoutDto } from '#shared/types/client/dto/checkout.dto'
import type { ShopCheckoutDto } from '#shared/types/client/dto/shop-checkout.dto'

export interface CheckoutResponse {
  bookingId: string
  status: 'SiteRequest' | 'InProgress' | 'Booked' | 'Cancelled' | 'Closed' | 'Overdue'
  clientId: string | null
  createdTemporaryUser: boolean
}

export interface SessionUser {
  id: string
}

export interface NormalizedCheckoutItem {
  uuid: string
  amount: number
}

export interface NormalizedCheckoutPayload {
  items: NormalizedCheckoutItem[]
  orderType: 'delivery' | 'self-pickup'
  rentalPointId: string | null
  deliveryAddress: string | null
  deliveryLongitude: number | null
  deliveryLatitude: number | null
  parsedStartDate: Date
  parsedEndDate: Date
  name: string
  surname: string | null
  email: string
  phone: string
  comment: string | null
}

export interface ResolveBookingClientParams {
  sessionUserId: string | null
  name: string
  surname: string | null
  email: string
  phone: string
  comment: string | null
}

export interface CreateCheckoutBookingParams {
  dto: CheckoutDto
  sessionUserId: string | null
}

export interface ShopCheckoutResponse {
  saleOrderId: string
  status: SaleOrderStatus
  clientId: string | null
  createdTemporaryUser: boolean
}

export interface CreateCheckoutSaleOrderParams {
  dto: ShopCheckoutDto
  sessionUserId: string | null
}
