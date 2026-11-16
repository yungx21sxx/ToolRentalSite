export interface ShopCartFetchItemDto {
  slug: string
  amount: number
}

export interface ShopCartFetchDto {
  items: ShopCartFetchItemDto[]
}
