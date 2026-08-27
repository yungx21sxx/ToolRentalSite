import type { AdminProductPhotoValue } from '#shared/types/admin/product-crud'

export interface AdminProductCategoryOption {
  value: string
  label: string
}

export interface AdminProductSubCategoryOption {
  value: string
  label: string
  categoryId: string
}

export interface AdminProductRentalPointState {
  rentalPointId: string
  rentalPointLabel: string
  rentalPointAddress: string
  stockQuantity: number
  isActive: boolean
}

export interface AdminProductFormState {
  name: string
  SKU: string
  InventoryNumber: number
  categoryId: string
  subCategoryId: string
  descriptionHTML: string
  deposit: number
  dailyPrice: number
  purchasePrice: number
  rentalPoints: AdminProductRentalPointState[]
  photos: AdminProductPhotoValue[]
}

export interface AdminProductFormError {
  name?: string
  message: string
}

export interface AdminProductFormSubmitEvent<T> extends SubmitEvent {
  data: T
}
