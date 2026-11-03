import type { AdminCreateShiftDto } from '#shared/types/admin/dto/schedule.dto'
import type { AdminScheduleUpsertResponse } from '#shared/types/admin/response/schedule.response'

import { normalizeAdminCreateShiftPayload } from '#server/modules/admin/schedule/normalize'
import { createAdminShift } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleUpsertResponse> => {
  const dto = await readBody<AdminCreateShiftDto>(event)

  return createAdminShift(normalizeAdminCreateShiftPayload(dto))
})
