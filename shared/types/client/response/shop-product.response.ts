import type { ProductPhotoResponse, ProductRentalPointAvailabilityResponse, ProductSubCategoryResponse } from './product.response'

export interface ShopProductResponse {
  id: string
  name: string
  slug: string | null
  SKU: string
  photo: string | null
  photos: ProductPhotoResponse[]
  descriptionHTML: string | null
  salePrice: number
  saleStock: number
  isAvailable: boolean
  forSale: boolean
  forRent: boolean
  dailyPrice: number
  rentStock: number
  rentalPoints: ProductRentalPointAvailabilityResponse[]
  salePoints: ProductRentalPointAvailabilityResponse[]
  subCategory: ProductSubCategoryResponse
}

export interface ShopSimilarProductItem {
  id: string
  slug: string | null
  name: string
  SKU: string
  photo: string | null
  salePrice: number
  isAvailable: boolean
}

export interface ShopSimilarProductsResponse {
  items: ShopSimilarProductItem[]
  totalCount: number
}

export interface ShopHomeCategoryShelf {
  id: string
  name: string
  slug: string
  totalCount: number
  items: ShopSimilarProductItem[]
}

export interface ShopHomeProductsResponse {
  categories: ShopHomeCategoryShelf[]
}
