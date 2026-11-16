import type {
  AdminCreateRentalPointDto,
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'

import { normalizeAdminCreateRentalPointPayload, normalizeAdminRentalPointId } from '#server/modules/admin/rental-points/normalize'
import { updateAdminRentalPoint } from '#server/modules/admin/rental-points/service'

export default defineEventHandler(async (event): Promise<AdminRentalPointResponse> => {
  const rentalPointId = normalizeAdminRentalPointId(getRouterParam(event, 'uuid'))
  const dto = await readBody<AdminCreateRentalPointDto>(event)
  const payload = normalizeAdminCreateRentalPointPayload(dto)

  return updateAdminRentalPoint(rentalPointId, payload)
})
