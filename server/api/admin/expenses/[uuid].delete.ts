import { deleteAdminExpense } from '#server/modules/admin/expenses/service'

export default defineEventHandler(async (event) => {
  const expenseId = getRouterParam(event, 'uuid')
  const sessionUser = event.context.user

  return deleteAdminExpense(expenseId ?? '', sessionUser?.id ?? null)
})
