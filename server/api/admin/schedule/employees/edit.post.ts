import type { AdminEditEmployeeDto } from '#shared/types/admin/dto/schedule.dto'
import type { AdminScheduleUpsertResponse } from '#shared/types/admin/response/schedule.response'

import { normalizeAdminEditEmployeePayload } from '#server/modules/admin/schedule/normalize'
import { updateAdminEmployee } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleUpsertResponse> => {
  const dto = await readBody<AdminEditEmployeeDto>(event)

  return updateAdminEmployee(normalizeAdminEditEmployeePayload(dto))
})
