import type { BookingStatus } from '#shared/enums/bookings'

export interface ProductCalendarBooking {
  id: string
  startDate: string
  endDate: string
  status: BookingStatus
  customerName: string
  quantity: number
}

export interface ProductCalendarBookingsResponse {
  items: ProductCalendarBooking[]
}
