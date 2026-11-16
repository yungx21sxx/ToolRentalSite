export interface ProductCategoryResponse {
  id: string
  name: string
  slug: string
}

export interface ProductSubCategoryResponse {
  id: string
  name: string
  slug: string
  category: ProductCategoryResponse
}

export interface ProductPhotoResponse {
  id: string
  urlMin: string
  urlFull: string
  rotation: number
  position: number
}

export interface ProductRentalPointAvailabilityResponse {
  rentalPointId: string
  label: string
  stockQuantity: number
}

export interface ProductResponse {
  id: string
  name: string
  SKU: string
  photo: string | null
  photos: ProductPhotoResponse[]
  dailyPrice: number
  deposit: number
  descriptionHTML: string | null
  amount: number
  rentalDays: number
  totalPrice: number
  availableQuantity: number
  rentalPoints: ProductRentalPointAvailabilityResponse[]
  salePoints: ProductRentalPointAvailabilityResponse[]
  isAvailable: boolean
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  slug: string | null
  subCategory: ProductSubCategoryResponse
}
