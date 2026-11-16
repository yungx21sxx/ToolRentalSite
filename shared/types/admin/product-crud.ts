export interface AdminProductRentalPointValue {
  rentalPointId: string
  stockQuantity: number
  isActive: boolean
  saleStock: number
  saleActive: boolean
}

export interface AdminProductPhotoValue {
  id: string
  urlMin: string
  urlFull: string
  rotation: number
  position: number
}

export interface AdminProductPayload {
  name: string
  SKU: string | null
  InventoryNumber: string | null
  subCategoryId: string
  descriptionHTML: string | null
  deposit: number
  dailyPrice: number
  purchasePrice: number
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  slug: string | null
  rentalPoints: AdminProductRentalPointValue[]
  photos: AdminProductPhotoValue[]
}

export interface AdminCreateProductDto extends AdminProductPayload {}

export interface AdminEditProductDto extends AdminProductPayload {
  id: string
}

export interface AdminProductSubCategoryOption {
  value: string
  name: string
  label: string
  slug: string
  categoryId: string
  categoryName: string
  categorySlug: string
}

export interface AdminProductCategorySubCategoryItem {
  id: string
  name: string
  slug: string
  productCount: number
}

export interface AdminProductCategoryItem {
  id: string
  name: string
  slug: string
  productCount: number
  subCategories: AdminProductCategorySubCategoryItem[]
}

export interface AdminProductRentalPointOption {
  value: string
  label: string
  address: string
  lat: number | null
  lng: number | null
}

export interface AdminProductFormResponse {
  product: (AdminProductPayload & { id: string }) | null
  categories: AdminProductCategoryItem[]
  subCategories: AdminProductSubCategoryOption[]
  rentalPoints: AdminProductRentalPointOption[]
}

export interface AdminProductUpsertResponse {
  id: string
}

export interface PhotoUploadResponse {
  id: string
  urlMin: string
  urlFull: string
  rotation: number
  position: number
}
