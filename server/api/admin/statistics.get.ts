import type { AdminStatisticsResponse } from '#shared/types/admin/response/statistics.response'

import { getQuery } from 'h3'
import { getAdminStatistics } from '#server/modules/admin/statistics/service'

export default defineEventHandler<Promise<AdminStatisticsResponse>>(async (event) => {
  const query = getQuery(event)

  return getAdminStatistics({
    startDate: typeof query.startDate === 'string' ? query.startDate : null,
    endDate: typeof query.endDate === 'string' ? query.endDate : null,
    pickupPointId: typeof query.pickupPointId === 'string' ? query.pickupPointId : null
  })
})
