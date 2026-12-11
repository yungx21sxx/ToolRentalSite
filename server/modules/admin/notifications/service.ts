import type {
  AdminNotificationListResponse,
  AdminNotificationTypeName
} from '#shared/types/admin/response/admin-notification.response'

import { prisma } from '#server/shared/prisma'

const LIST_LIMIT = 50

export async function listAdminNotifications(): Promise<AdminNotificationListResponse> {
  const rows = await prisma.adminNotification.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    take: LIST_LIMIT
  })

  return {
    items: rows.map(row => ({
      id: row.id,
      type: row.type as AdminNotificationTypeName,
      text: row.text,
      bookingId: row.bookingId,
      saleOrderId: row.saleOrderId,
      createdAt: row.createdAt.toISOString()
    }))
  }
}
