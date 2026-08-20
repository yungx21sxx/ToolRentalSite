import type { OrderType } from './catalog-fetch.dto'

export interface CartFetchItemDto {
  uuid: string
  amount: number
}

export interface CartFetchDto {
  items: CartFetchItemDto[]
  orderType?: OrderType
  rentalPointId?: string | null
  startDate?: string | null
  endDate?: string | null
}
