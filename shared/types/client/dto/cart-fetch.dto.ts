export interface CartFetchItemDto {
  uuid: string
  amount: number
}

export interface CartFetchDto {
  items: CartFetchItemDto[]
  rentalPointId?: string | null
  startDate?: string | null
  endDate?: string | null
}
