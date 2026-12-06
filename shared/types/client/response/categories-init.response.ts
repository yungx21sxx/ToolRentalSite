import type { DeliverySettings } from '#shared/types/delivery-settings'

export interface CatalogInitSubCategoryResponse {
  id: string
  name: string
  slug: string
  productCount: Count
}

export interface CatalogInitCategoryResponse {
  id: string
  name: string
  slug: string
  productCount: Count
  subCategories: CatalogInitSubCategoryResponse[]
}

export interface Count { rent: number, sale: number }

export type CategoriesInitResponse = CatalogInitCategoryResponse[]

export interface RentalPoint {
  id: string
  label: string
  address: string
}

export interface RentalPointOption {
  label: string
  value: string
}

export interface SiteInitResponse {
  categories: CategoriesInitResponse
  rentalPoints: RentalPoint[]
  deliverySettings: DeliverySettings
}
