import type { BookingStatus } from '#shared/enums/bookings'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

export interface AdminBookingItemValue {
  productId: string
  quantity: number
}

export interface AdminBookingExtraServiceValue {
  name: string
  price: number
}

export interface AdminBookingPayload {
  startDate: string
  endDate: string
  closeDate: string | null
  orderType: OrderType
  pickupPointId: string | null
  deliveryAddress: string | null
  status: BookingStatus
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  deposit: number
  clientId: string | null
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  comment: string | null
  items: AdminBookingItemValue[]
  extraServices: AdminBookingExtraServiceValue[]
}

export interface AdminCreateBookingDto extends AdminBookingPayload {
  deliveryLongitude: number | null
  deliveryLatitude: number | null
  deliveryCost: number
}

export interface AdminEditBookingDto extends AdminCreateBookingDto {
  id: string
  returnDeposit?: boolean
  depositComment?: string | null
}

export interface AdminBookingSubCategoryOption {
  value: string
  name: string
  label: string
  slug: string
  categoryId: string
  categoryName: string
  categorySlug: string
}

export interface AdminBookingRentalPointOption {
  value: string
  label: string
  address: string
}

export interface AdminBookingFormItemValue {
  productId: string
  productName: string
  productSKU: string
  productPhoto: string | null
  availableQuantity: number
  quantity: number
  dailyPrice: number
  deposit: number
}

export interface AdminBookingFormExtraServiceValue {
  id: string
  name: string
  price: number
}

export interface AdminBookingExtraServiceOption {
  id: string
  name: string
  price: number
  label: string
}

export interface AdminBookingFormUserValue {
  id: string
  fullName: string
}

export interface AdminBookingFormValue extends AdminBookingPayload {
  id: string
  deliveryCost: number
  items: AdminBookingFormItemValue[]
  extraServices: AdminBookingFormExtraServiceValue[]
  user: AdminBookingFormUserValue | null
}

export interface AdminBookingFormResponse {
  booking: AdminBookingFormValue | null
  subCategories: AdminBookingSubCategoryOption[]
  rentalPoints: AdminBookingRentalPointOption[]
  extraServices: AdminBookingExtraServiceOption[]
}

export interface AdminBookingUpsertResponse {
  id: string
}
