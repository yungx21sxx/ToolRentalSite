import type { AdminScheduleWeekResponse } from '#shared/types/admin/response/schedule.response'

import { normalizeScheduleWeekQuery } from '#server/modules/admin/schedule/normalize'
import { getAdminScheduleWeek } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (event): Promise<AdminScheduleWeekResponse> => {
  const query = getQuery(event)

  return getAdminScheduleWeek(normalizeScheduleWeekQuery(query))
})
