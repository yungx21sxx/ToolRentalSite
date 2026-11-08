import type {
  AdminCreateProductDto,
  AdminEditProductDto,
  AdminProductFormResponse,
  AdminProductPayload,
  AdminProductPhotoValue,
  AdminProductRentalPointValue
} from '#shared/types/admin/product-crud'

export interface NormalizedAdminProductRentalPoint extends AdminProductRentalPointValue {}
export interface NormalizedAdminProductPhoto extends AdminProductPhotoValue {}

export interface NormalizedAdminProductPayload extends AdminProductPayload {
  name: string
  SKU: string | null
  InventoryNumber: string | null
  subCategoryId: string
  descriptionHTML: string | null
  deposit: number
  dailyPrice: number
  purchasePrice: number
  rentalPoints: NormalizedAdminProductRentalPoint[]
  photos: NormalizedAdminProductPhoto[]
}

export interface NormalizedAdminEditProductPayload extends NormalizedAdminProductPayload {
  id: string
}

export interface UpsertAdminProductParams {
  payload: NormalizedAdminProductPayload
  productId?: string
}

export type AdminProductFormData = AdminProductFormResponse
export type CreateAdminProductParams = AdminCreateProductDto
export type EditAdminProductParams = AdminEditProductDto
