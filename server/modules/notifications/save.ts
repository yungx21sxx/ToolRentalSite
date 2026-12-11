import type { AdminNotificationTypeName } from '#shared/types/admin/response/admin-notification.response'

import { prisma } from '#server/shared/prisma'

const notificationTypes = new Set<AdminNotificationTypeName>(['Booking', 'SaleOrder', 'OverdueBooking'])

export async function saveAdminNotification(input: {
  type: AdminNotificationTypeName
  text: string
  bookingId?: string | null
  saleOrderId?: string | null
}) {
  if (!notificationTypes.has(input.type)) {
    return
  }

  await prisma.adminNotification.create({
    data: {
      type: input.type,
      text: input.text,
      bookingId: input.bookingId || null,
      saleOrderId: input.saleOrderId || null
    }
  })
}
