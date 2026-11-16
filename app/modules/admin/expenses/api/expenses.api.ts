import type {
  AdminCreateExpenseDto,
  ExpensesTableFetchDto
} from '#shared/types/admin/dto/expense.dto'
import type {
  AdminExpenseFormResponse,
  AdminExpenseTableResponse,
  AdminExpenseUpsertResponse
} from '#shared/types/admin/response/expense.respons'

import { apiFetch } from '~/common/api/client'

export function fetchAdminExpenseForm() {
  return apiFetch<AdminExpenseFormResponse>('/api/admin/expenses/form')
}

export function fetchAdminExpenses(dto: ExpensesTableFetchDto) {
  return apiFetch<AdminExpenseTableResponse>('/api/admin/expenses', {
    method: 'POST',
    body: dto
  })
}

export function createAdminExpenseRequest(dto: AdminCreateExpenseDto) {
  return apiFetch<AdminExpenseUpsertResponse>('/api/admin/expenses/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Расход сохранён.'
  })
}

export function deleteAdminExpenseRequest(expenseId: string) {
  return apiFetch<{ id: string }>(`/api/admin/expenses/${encodeURIComponent(expenseId)}`, {
    method: 'DELETE',
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Расход удалён.'
  })
}
