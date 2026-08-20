import type { BookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFormResponse,
  AdminCreateBookingDto
} from '#shared/types/admin/booking-crud'

export interface NormalizedAdminBookingItem {
  productId: string
  quantity: number
}

export interface NormalizedAdminBookingPayload extends Omit<
  AdminCreateBookingDto,
  'items'
  | 'startDate'
  | 'endDate'
  | 'closeDate'
  | 'pickupPointId'
  | 'clientId'
  | 'customerName'
  | 'customerPhone'
  | 'customerEmail'
  | 'comment'
  | 'totalCost'
  | 'deposit'
  | 'status'
> {
  startDate: string
  endDate: string
  closeDate: string | null
  orderType: AdminCreateBookingDto['orderType']
  pickupPointId: string | null
  deliveryAddress: string | null
  parsedStartDate: Date
  parsedEndDate: Date
  parsedCloseDate: Date | null
  status: BookingStatus
  totalCost: number
  deposit: number
  clientId: string | null
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  comment: string | null
  items: NormalizedAdminBookingItem[]
}

export interface NormalizedAdminEditBookingPayload extends NormalizedAdminBookingPayload {
  id: string
}

export type AdminBookingFormData = AdminBookingFormResponse
