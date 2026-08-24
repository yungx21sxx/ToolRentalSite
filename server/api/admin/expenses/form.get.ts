import type { AdminExpenseFormResponse } from '#shared/types/admin/response/expense.respons'

import { getAdminExpenseFormData } from '#server/modules/admin/expenses/service'

export default defineEventHandler(async (): Promise<AdminExpenseFormResponse> => {
  return getAdminExpenseFormData()
})
