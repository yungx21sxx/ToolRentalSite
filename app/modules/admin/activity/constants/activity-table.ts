import type {
  ActivityActionName,
  ActivityEntityTypeName
} from '#shared/types/admin/dto/activity-query.dto'

export const ADMIN_ACTIVITY_TABLE_KEY = 'admin-activity-journal'

export const activityActionOptions: Array<{ label: string, value: ActivityActionName }> = [
  { label: 'Создание', value: 'Create' },
  { label: 'Изменение', value: 'Update' },
  { label: 'Смена статуса', value: 'StatusChange' },
  { label: 'Удаление', value: 'Delete' }
]

export const activityActionLabels: Record<ActivityActionName, string> = {
  Create: 'Создание',
  Update: 'Изменение',
  StatusChange: 'Смена статуса',
  Delete: 'Удаление'
}

export const activityEntityLabels: Record<ActivityEntityTypeName, string> = {
  Product: 'Товар',
  Booking: 'Аренда',
  User: 'Пользователь',
  SaleOrder: 'Продажа',
  Expense: 'Расход'
}

export const activityEntityOptions: Array<{ label: string, value: ActivityEntityTypeName }> = [
  { label: 'Товар', value: 'Product' },
  { label: 'Аренда', value: 'Booking' },
  { label: 'Продажа', value: 'SaleOrder' },
  { label: 'Пользователь', value: 'User' },
  { label: 'Расход', value: 'Expense' }
]

export const adminActivityTableColumns = [
  {
    accessorKey: 'createdAt',
    header: 'Время'
  },
  {
    accessorKey: 'action',
    header: 'Операция'
  },
  {
    accessorKey: 'entityType',
    header: 'Объект'
  },
  {
    accessorKey: 'summary',
    header: 'Событие'
  },
  {
    accessorKey: 'actorName',
    header: 'Сотрудник'
  }
] as const
