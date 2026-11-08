export interface AdminProductTableRowResponse {
  id: string
  createdAt: string
  name: string
  SKU: string
  photo: string | null
  categoryName: string
  subcategoryName: string
  rentalPointLabels: string[]
  dailyPrice: number
  purchasePrice: number
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  availableQuantity: number
  bookingsCount: number
  profit: number
}

export interface AdminProductTableMetaResponse {
  page: number
  pageSize: number
  total: number
  pageCount: number
}

export interface AdminProductFilterSubcategoryOption {
  id: string
  name: string
}

export interface AdminProductFilterCategoryOption {
  id: string
  name: string
  subcategories: AdminProductFilterSubcategoryOption[]
}

export interface AdminProductFilterRentalPointOption {
  id: string
  label: string
}

export interface AdminProductTableFiltersResponse {
  categories: AdminProductFilterCategoryOption[]
  rentalPoints: AdminProductFilterRentalPointOption[]
}

export interface AdminProductTableResponse {
  items: AdminProductTableRowResponse[]
  meta: AdminProductTableMetaResponse
  filters: AdminProductTableFiltersResponse
}
