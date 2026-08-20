import type {
  AdminBookingUpsertResponse,
  AdminCreateBookingDto
} from '#shared/types/admin/booking-crud'

import { normalizeAdminCreateBookingPayload } from '#server/modules/admin/booking-crud/normalize'
import { createAdminBooking } from '#server/modules/admin/booking-crud/service'

export default defineEventHandler(async (event): Promise<AdminBookingUpsertResponse> => {
  const dto = await readBody<AdminCreateBookingDto>(event)
  const payload = normalizeAdminCreateBookingPayload(dto)
  const sessionUser = event.context.user

  return createAdminBooking(payload, sessionUser?.id ?? null)
})
