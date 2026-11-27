import type { AdminStatisticsResponse } from '#shared/types/admin/response/statistics.response'

import { apiFetch } from '~/common/api/client'

export interface AdminStatisticsQuery {
  startDate?: string | null
  endDate?: string | null
  pickupPointId?: string | null
}

export function fetchAdminStatistics(query: AdminStatisticsQuery = {}) {
  return apiFetch<AdminStatisticsResponse>('/api/admin/statistics', {
    query
  })
}
