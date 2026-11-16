import type { ActivityQueryDto } from '#shared/types/admin/dto/activity-query.dto'
import type { ActivityJournalResponse } from '#shared/types/admin/response/activity.response'

import { getAdminActivityJournal } from '#server/modules/admin/activity-log/service'

export default defineEventHandler(async (event): Promise<ActivityJournalResponse> => {
  const dto = await readBody<ActivityQueryDto>(event)

  return getAdminActivityJournal(dto)
})
