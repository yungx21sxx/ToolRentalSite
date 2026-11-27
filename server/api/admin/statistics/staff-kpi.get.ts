import type { AdminStaffKpiResponse } from '#shared/types/admin/response/staff-kpi.response'

import { getQuery } from 'h3'
import { getAdminStaffKpi } from '#server/modules/admin/statistics/staff-kpi'

export default defineEventHandler<Promise<AdminStaffKpiResponse>>(async (event) => {
  const query = getQuery(event)

  return getAdminStaffKpi({
    startDate: typeof query.startDate === 'string' ? query.startDate : null,
    endDate: typeof query.endDate === 'string' ? query.endDate : null,
    userId: typeof query.userId === 'string' ? query.userId : null
  })
})
