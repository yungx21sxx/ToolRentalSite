import type { AdminDeleteRentalPointResponse } from '#shared/types/admin/rental-point-crud'

import { normalizeAdminRentalPointId } from '#server/modules/admin/rental-points/normalize'
import { deleteAdminRentalPoint } from '#server/modules/admin/rental-points/service'

export default defineEventHandler(async (event): Promise<AdminDeleteRentalPointResponse> => {
  const rentalPointId = normalizeAdminRentalPointId(getRouterParam(event, 'uuid'))

  return deleteAdminRentalPoint(rentalPointId)
})
