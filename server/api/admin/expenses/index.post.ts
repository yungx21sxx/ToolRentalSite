import type { ExpensesTableFetchDto } from '#shared/types/admin/dto/expense.dto'
import type { AdminExpenseTableResponse } from '#shared/types/admin/response/expense.respons'

import { getAdminExpensesTable } from '#server/modules/admin/expenses/service'
import { normalizeExpensesTableFetchDto } from '#server/modules/admin/expenses/normalize'

export default defineEventHandler(async (event): Promise<AdminExpenseTableResponse> => {
  const dto = await readBody<ExpensesTableFetchDto>(event)
  const payload = normalizeExpensesTableFetchDto(dto)

  return getAdminExpensesTable(payload)
})
