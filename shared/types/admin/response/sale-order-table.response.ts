import type { SaleOrderStatus } from '#shared/enums/sale-orders'

export type AdminSaleOrderType = 'Delivery' | 'SelfPickup'

export interface AdminSaleOrderTableProductResponse {
  productId: string
  productShortName: string
  quantity: number
}

export interface AdminSaleOrderTableRowResponse {
  id: string
  createdAt: string
  userId: string | null
  userFullName: string
  phone: string
  type: AdminSaleOrderType
  deliveryAddress: string | null
  pickupPointId: string
  pickupPointLabel: string
  status: SaleOrderStatus
  totalCost: number
  saleAmount: number
  saleTotalCost: number
  products: AdminSaleOrderTableProductResponse[]
}

export interface AdminSaleOrderTableMetaResponse {
  page: number
  pageSize: number
  total: number
  pageCount: number
}

export interface AdminSaleOrderFilterSubcategoryOption {
  id: string
  name: string
}

export interface AdminSaleOrderFilterCategoryOption {
  id: string
  name: string
  subcategories: AdminSaleOrderFilterSubcategoryOption[]
}

export interface AdminSaleOrderFilterRentalPointOption {
  id: string
  label: string
}

export interface AdminSaleOrderTableFiltersResponse {
  categories: AdminSaleOrderFilterCategoryOption[]
  rentalPoints: AdminSaleOrderFilterRentalPointOption[]
}

export interface AdminSaleOrderTableResponse {
  items: AdminSaleOrderTableRowResponse[]
  meta: AdminSaleOrderTableMetaResponse
  filters: AdminSaleOrderTableFiltersResponse
}
