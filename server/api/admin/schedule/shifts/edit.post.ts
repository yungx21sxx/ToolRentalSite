import type { AdminEditShiftDto } from '#shared/types/admin/dto/schedule.dto'
import type { AdminScheduleUpsertResponse } from '#shared/types/admin/response/schedule.response'

import { normalizeAdminEditShiftPayload } from '#server/modules/admin/schedule/normalize'
import { updateAdminShift } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleUpsertResponse> => {
  const dto = await readBody<AdminEditShiftDto>(event)

  return updateAdminShift(normalizeAdminEditShiftPayload(dto))
})
