import type { AdminCreateExpenseDto } from '#shared/types/admin/dto/expense.dto'
import type {
  AdminExpenseCategoryOption,
  AdminExpenseFormResponse,
  AdminExpenseRentalPointOption
} from '#shared/types/admin/response/expense.respons'

export type AdminExpenseCategoryMode = 'existing' | 'new'

export interface AdminExpenseFormState {
  title: string
  amount: number
  expenseDate: string
  rentalPointId: string
  comment: string
  categoryMode: AdminExpenseCategoryMode
  categoryId: string
  newCategoryName: string
}

export interface AdminExpenseFormError {
  name?: keyof AdminExpenseFormState
  message: string
}

export interface AdminExpenseFormSubmitEvent<T = AdminExpenseFormState> extends SubmitEvent {
  data: T
}

export type AdminExpenseFormData = AdminExpenseFormResponse
export type CreateAdminExpenseParams = AdminCreateExpenseDto
export type AdminExpenseFormCategoryOption = AdminExpenseCategoryOption
export type AdminExpenseFormRentalPointOption = AdminExpenseRentalPointOption
