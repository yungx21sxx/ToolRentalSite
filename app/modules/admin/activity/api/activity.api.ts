import type { ActivityQueryDto } from '#shared/types/admin/dto/activity-query.dto'
import type { ActivityJournalResponse } from '#shared/types/admin/response/activity.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminActivity(dto: ActivityQueryDto) {
  return apiFetch<ActivityJournalResponse>('/api/admin/activity', {
    method: 'POST',
    body: dto
  })
}
