export const adminNotificationTypes = ['Booking', 'SaleOrder', 'OverdueBooking'] as const

export type AdminNotificationTypeName = typeof adminNotificationTypes[number]

export interface AdminNotificationItemResponse {
  id: string
  type: AdminNotificationTypeName
  text: string
  bookingId: string | null
  saleOrderId: string | null
  createdAt: string
}

export interface AdminNotificationListResponse {
  items: AdminNotificationItemResponse[]
}
