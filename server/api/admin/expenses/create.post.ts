import type { AdminCreateExpenseDto } from '#shared/types/admin/dto/expense.dto'
import type { AdminExpenseUpsertResponse } from '#shared/types/admin/response/expense.respons'

import { normalizeAdminCreateExpensePayload } from '#server/modules/admin/expenses/normalize'
import { createAdminExpense } from '#server/modules/admin/expenses/service'

export default defineEventHandler(async (event): Promise<AdminExpenseUpsertResponse> => {
  const dto = await readBody<AdminCreateExpenseDto>(event)
  const payload = normalizeAdminCreateExpensePayload(dto)
  const sessionUser = event.context.user

  return createAdminExpense(payload, sessionUser?.id ?? null)
})
