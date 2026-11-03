import type { AdminCreateEmployeeDto } from '#shared/types/admin/dto/schedule.dto'
import type { AdminScheduleUpsertResponse } from '#shared/types/admin/response/schedule.response'

import { normalizeAdminCreateEmployeePayload } from '#server/modules/admin/schedule/normalize'
import { createAdminEmployee } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleUpsertResponse> => {
  const dto = await readBody<AdminCreateEmployeeDto>(event)

  return createAdminEmployee(normalizeAdminCreateEmployeePayload(dto))
})
