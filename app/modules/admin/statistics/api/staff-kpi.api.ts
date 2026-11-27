import type { AdminStaffKpiResponse } from '#shared/types/admin/response/staff-kpi.response'

import { apiFetch } from '~/common/api/client'

export interface AdminStaffKpiQuery {
  startDate?: string | null
  endDate?: string | null
  userId?: string | null
}

export function fetchAdminStaffKpi(query: AdminStaffKpiQuery = {}) {
  return apiFetch<AdminStaffKpiResponse>('/api/admin/statistics/staff-kpi', {
    query
  })
}
