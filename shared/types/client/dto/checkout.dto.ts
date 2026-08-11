import type { CartFetchItemDto } from '#shared/types/client/dto/cart-fetch.dto'

export interface CheckoutDto {
  items: CartFetchItemDto[]
  rentalPointId: string
  startDate: string
  endDate: string
  name: string
  surname?: string | null
  email: string
  phone: string
  comment?: string | null
}
