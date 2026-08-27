import type { BookingStatus } from '#shared/enums/bookings'

export type AdminBookingType = 'Delivery' | 'SelfPickup'

export interface AdminBookingTableProductResponse {
  productId: string
  productShortName: string
}

export interface AdminBookingTableExtraServiceResponse {
  name: string
  price: number
}

export interface AdminBookingTableRowResponse {
  id: string
  createdAt: string
  startDate: string
  endDate: string
  closeDate: string | null
  userId: string | null
  userFullName: string
  phone: string
  type: AdminBookingType
  deliveryAddress: string | null
  pickupPointId: string
  pickupPointLabel: string
  status: BookingStatus
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  deposit: number
  productId: string | null
  productShortName: string
  products: AdminBookingTableProductResponse[]
  extraServices: AdminBookingTableExtraServiceResponse[]
}

export interface AdminBookingTableMetaResponse {
  page: number
  pageSize: number
  total: number
  pageCount: number
}

export interface AdminBookingFilterSubcategoryOption {
  id: string
  name: string
}

export interface AdminBookingFilterCategoryOption {
  id: string
  name: string
  subcategories: AdminBookingFilterSubcategoryOption[]
}

export interface AdminBookingFilterRentalPointOption {
  id: string
  label: string
}

export interface AdminProductBookingTableFiltersResponse {
  rentalPoints: AdminBookingFilterRentalPointOption[]
}

export interface AdminBookingTableFiltersResponse {
  categories: AdminBookingFilterCategoryOption[]
  rentalPoints: AdminBookingFilterRentalPointOption[]
}

export interface AdminBookingTableResponse {
  items: AdminBookingTableRowResponse[]
  meta: AdminBookingTableMetaResponse
  filters: AdminBookingTableFiltersResponse
}

export interface AdminProductBookingTableResponse {
  items: AdminBookingTableRowResponse[]
  meta: AdminBookingTableMetaResponse
  filters: AdminProductBookingTableFiltersResponse
}
