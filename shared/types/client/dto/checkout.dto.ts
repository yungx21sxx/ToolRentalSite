import type { CartFetchItemDto } from '#shared/types/client/dto/cart-fetch.dto'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

export interface CheckoutDto {
  items: CartFetchItemDto[]
  orderType?: OrderType
  rentalPointId?: string | null
  deliveryAddress?: string | null
  deliveryLongitude?: number | null
  deliveryLatitude?: number | null
  startDate: string
  endDate: string
  name: string
  surname?: string | null
  email: string
  phone: string
  comment?: string | null
}
