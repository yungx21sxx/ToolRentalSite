import type { AdminScheduleEmployeesResponse } from '#shared/types/admin/response/schedule.response'

import { getAdminScheduleEmployees } from '#server/modules/admin/schedule/service'

export default defineEventHandler(async (): Promise<AdminScheduleEmployeesResponse> => {
  return getAdminScheduleEmployees()
})
