import type { AdminScheduleUpsertResponse } from '#shared/types/admin/response/schedule.response'

import { deleteAdminShift } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleUpsertResponse> => {
  const shiftId = getRouterParam(event, 'uuid')

  return deleteAdminShift(shiftId ?? '')
})
