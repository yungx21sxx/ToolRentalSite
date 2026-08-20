import type {
  AdminBookingUpsertResponse,
  AdminEditBookingDto
} from '#shared/types/admin/booking-crud'

import { normalizeAdminEditBookingPayload } from '#server/modules/admin/booking-crud/normalize'
import { updateAdminBooking } from '#server/modules/admin/booking-crud/service'

export default defineEventHandler(async (event): Promise<AdminBookingUpsertResponse> => {
  const dto = await readBody<AdminEditBookingDto>(event)
  const payload = normalizeAdminEditBookingPayload(dto)
  const sessionUser = event.context.user

  return updateAdminBooking(payload, sessionUser?.id ?? null)
})
