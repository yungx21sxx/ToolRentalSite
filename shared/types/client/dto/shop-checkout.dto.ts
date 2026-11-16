import type { OrderType } from './catalog-fetch.dto'
import type { ShopCartFetchItemDto } from './shop-cart-fetch.dto'

export interface ShopCheckoutDto {
  items: ShopCartFetchItemDto[]
  orderType?: OrderType
  rentalPointId?: string | null
  deliveryAddress?: string | null
  deliveryLongitude?: number | null
  deliveryLatitude?: number | null
  name: string
  surname?: string | null
  email: string
  phone: string
  comment?: string | null
}
