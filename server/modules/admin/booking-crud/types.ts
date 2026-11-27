import type { BookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFormResponse,
  AdminCreateBookingDto
} from '#shared/types/admin/booking-crud'

export interface NormalizedAdminBookingItem {
  productId: string
  quantity: number
}

export interface NormalizedAdminBookingExtraService {
  name: string
  price: number
}

export interface NormalizedAdminBookingPayload extends Omit<
  AdminCreateBookingDto,
  'items'
  | 'startDate'
  | 'endDate'
  | 'closeDate'
  | 'pickupPointId'
  | 'deliveryLongitude'
  | 'deliveryLatitude'
  | 'clientId'
  | 'customerName'
  | 'customerPhone'
  | 'customerEmail'
  | 'comment'
  | 'saleAmount'
  | 'totalCost'
  | 'saleTotalCost'
  | 'deposit'
  | 'status'
> {
  startDate: string
  endDate: string
  closeDate: string | null
  orderType: AdminCreateBookingDto['orderType']
  pickupPointId: string | null
  deliveryAddress: string | null
  deliveryLongitude: number | null
  deliveryLatitude: number | null
  deliveryCost: number
  parsedStartDate: Date
  parsedEndDate: Date
  parsedCloseDate: Date | null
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
  items: NormalizedAdminBookingItem[]
  extraServices: NormalizedAdminBookingExtraService[]
}

export interface NormalizedAdminEditBookingPayload extends NormalizedAdminBookingPayload {
  id: string
  returnDeposit: boolean
  depositComment?: string | null
}

export type AdminBookingFormData = AdminBookingFormResponse
