import type {
  AdminUserFormError,
  AdminUserFormState
} from '../types/form'

function validateRequiredText(
  value: string,
  name: keyof AdminUserFormState,
  label: string
) {
  if (!value.trim()) {
    return {
      name,
      message: `${label} обязательно для заполнения`
    } satisfies AdminUserFormError
  }

  return null
}

function validateEmail(value: string) {
  return /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value)
}

function validatePhone(value: string) {
  return /^\+7\d{10}$/.test(value)
}

export function validateAdminUserForm(
  formState: AdminUserFormState
): AdminUserFormError[] {
  const errors: AdminUserFormError[] = []

  const nameError = validateRequiredText(formState.name, 'name', 'Имя')

  if (nameError) {
    errors.push(nameError)
  }

  const phoneError = validateRequiredText(formState.phone, 'phone', 'Телефон')

  if (phoneError) {
    errors.push(phoneError)
  }

  if (formState.phone.trim() && !validatePhone(formState.phone.trim())) {
    errors.push({
      name: 'phone',
      message: 'Телефон должен быть в формате +7XXXXXXXXXX'
    })
  }

  if (formState.email.trim() && !validateEmail(formState.email.trim().toLowerCase())) {
    errors.push({
      name: 'email',
      message: 'Некорректный формат почты'
    })
  }
  return errors
}
