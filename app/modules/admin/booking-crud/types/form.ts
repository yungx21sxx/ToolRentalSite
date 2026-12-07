import type { BookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFormResponse,
  AdminCreateBookingDto,
  AdminEditBookingDto
} from '#shared/types/admin/booking-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { DeliveryQuote } from '#shared/types/delivery-quote'

export interface AdminBookingCategoryOption {
  value: string
  label: string
}

export interface AdminBookingSubCategoryOption {
  value: string
  label: string
  categoryId: string
}

export interface AdminBookingItemState {
  productId: string
  productName: string
  productSKU: string
  productPhoto: string | null
  availableQuantity: number
  quantity: number
  dailyPrice: number
  deposit: number
}

export interface AdminBookingNewExtraServiceState {
  name: string
  price: number
}

export interface AdminBookingFormState {
  startDate: string
  endDate: string
  closeDate: string
  orderType: OrderType
  pickupPointId: string
  deliveryAddress: string
  deliveryCost: number
  deliveryQuote: DeliveryQuote | null
  deliveryAddressDraft: string
  status: BookingStatus
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  deposit: number
  clientId: string
  clientFullName: string
  customerFirstName: string
  customerSurname: string
  customerPatronymic: string
  customerPhone: string
  customerEmail: string
  comment: string
  categoryId: string
  subCategoryId: string
  items: AdminBookingItemState[]
  extraServiceIds: string[]
  newExtraServices: AdminBookingNewExtraServiceState[]
}

export interface AdminBookingFormError {
  name?: string
  message: string
}

export interface AdminBookingFormSubmitEvent<T> extends SubmitEvent {
  data: T
}

export type AdminBookingFormData = AdminBookingFormResponse
export type CreateAdminBookingParams = AdminCreateBookingDto
export type EditAdminBookingParams = AdminEditBookingDto
