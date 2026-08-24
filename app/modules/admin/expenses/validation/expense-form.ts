import type {
  AdminExpenseFormError,
  AdminExpenseFormState
} from '../types/form'

function validateRequiredText(
  value: string,
  name: keyof AdminExpenseFormState,
  label: string
) {
  if (!value.trim()) {
    return {
      name,
      message: `${label} обязательно для заполнения`
    } satisfies AdminExpenseFormError
  }

  return null
}

export function validateAdminExpenseForm(
  formState: AdminExpenseFormState
): AdminExpenseFormError[] {
  const errors: AdminExpenseFormError[] = []

  const titleError = validateRequiredText(formState.title, 'title', 'Название расхода')

  if (titleError) {
    errors.push(titleError)
  }

  if (!formState.expenseDate.trim()) {
    errors.push({
      name: 'expenseDate',
      message: 'Дата расхода обязательна'
    })
  }

  if (!Number.isFinite(formState.amount) || Number(formState.amount) <= 0) {
    errors.push({
      name: 'amount',
      message: 'Сумма должна быть больше нуля'
    })
  }

  if (formState.categoryMode === 'existing' && !formState.categoryId) {
    errors.push({
      name: 'categoryId',
      message: 'Выберите группу расходов'
    })
  }

  if (formState.categoryMode === 'new' && !formState.newCategoryName.trim()) {
    errors.push({
      name: 'newCategoryName',
      message: 'Укажите название новой группы'
    })
  }

  return errors
}
