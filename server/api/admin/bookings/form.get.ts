import type { AdminBookingFormResponse } from '#shared/types/admin/booking-crud'

import { getAdminBookingFormData } from '#server/modules/admin/booking-crud/service'

export default defineEventHandler(async (event): Promise<AdminBookingFormResponse> => {
  const query = getQuery(event)
  const bookingId = typeof query.id === 'string' ? query.id.trim() || undefined : undefined

  return getAdminBookingFormData(bookingId)
})
