import type {
  AdminUserClientType,
  AdminUserSource
} from '#shared/types/admin/user-crud'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export const adminUserRoleOptions = [
  {
    label: 'Пользователь',
    value: 'User' satisfies UserRoles
  },
  {
    label: 'Администратор',
    value: 'Admin' satisfies UserRoles
  },
  {
    label: 'Сотрудник',
    value: 'Employee' satisfies UserRoles
  }
]

export const adminUserSourceOptions = [
  {
    label: 'Вручную',
    value: 'Manual' satisfies AdminUserSource
  },
  {
    label: 'Через сайт',
    value: 'Submit' satisfies AdminUserSource
  }
]

export const adminUserClientTypeOptions = [
  {
    label: 'Физическое лицо',
    value: 'Individual' satisfies AdminUserClientType
  },
  {
    label: 'Юридическое лицо',
    value: 'Legal' satisfies AdminUserClientType
  }
]
