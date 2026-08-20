import type {
  AdminCreateRentalPointDto,
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'

import { normalizeAdminCreateRentalPointPayload } from '#server/modules/admin/rental-points/normalize'
import { createAdminRentalPoint } from '#server/modules/admin/rental-points/service'

export default defineEventHandler(async (event): Promise<AdminRentalPointResponse> => {
  const dto = await readBody<AdminCreateRentalPointDto>(event)
  const payload = normalizeAdminCreateRentalPointPayload(dto)

  return createAdminRentalPoint(payload)
})
