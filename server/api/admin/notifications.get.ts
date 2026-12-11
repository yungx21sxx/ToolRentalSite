import type { AdminNotificationListResponse } from '#shared/types/admin/response/admin-notification.response'

import { listAdminNotifications } from '#server/modules/admin/notifications/service'

export default defineEventHandler(async (): Promise<AdminNotificationListResponse> => {
  return listAdminNotifications()
})
