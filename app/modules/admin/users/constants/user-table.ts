import type {
  ClientStatus,
  SearchType,
  UserSource
} from '#shared/types/admin/dto/user-table-fetch.dto'
import type { AdminUserCurrentBookingStatus } from '#shared/types/admin/response/user-table.response'

import { SCOPES } from '#shared/auth/scopes'

export const ADMIN_USERS_TABLE_KEY = 'admin-users-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const SEARCH_DEBOUNCE_MS = 350

export const adminUsersTableColumns = [
  {
    accessorKey: 'createdAt',
    header: 'Создан'
  },
  {
    accessorKey: 'fullName',
    header: 'ФИО'
  },
  {
    accessorKey: 'debtAmount',
    header: 'Долг'
  },
  {
    accessorKey: 'phone',
    header: 'Телефон'
  },
  {
    accessorKey: 'currentBookingStatus',
    header: 'Текущая аренда'
  },
  {
    accessorKey: 'source',
    header: 'Источник'
  },
  {
    id: 'actions',
    header: ''
  }
] as const

export const searchTypeOptions = [
  { label: 'ФИО', value: 'full-name' satisfies SearchType },
  { label: 'Телефон', value: 'phone' satisfies SearchType }
]

export const roleOptions = [
  { label: 'Все роли', value: 'all' },
  { label: 'Администраторы', value: SCOPES.ADMIN },
  { label: 'Пользователи', value: SCOPES.USER }
]

export const sourceOptions = [
  { label: 'Все источники', value: 'all' },
  { label: 'Через сайт', value: 'submit' satisfies UserSource },
  { label: 'Вручную', value: 'manual' satisfies UserSource }
]

export const clientStatusOptions = [
  { label: 'Все клиенты', value: 'all' },
  { label: 'Без долга', value: 'debt-free' satisfies ClientStatus },
  { label: 'Должники', value: 'debtor' satisfies ClientStatus }
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]

export const sourceLabelMap: Record<UserSource, string> = {
  submit: 'Через сайт',
  manual: 'Вручную'
}

export const clientStatusLabelMap: Record<ClientStatus, string> = {
  'debt-free': 'Без долга',
  'debtor': 'Должник'
}

export const roleLabelMap: Record<'Admin' | 'User', string> = {
  Admin: 'Администратор',
  User: 'Пользователь'
}

export const bookingStatusMap: Record<
  Exclude<AdminUserCurrentBookingStatus, null>,
  { label: string, className: string }
> = {
  SiteRequest: {
    label: 'Заявка с сайта',
    className: 'border-warning/30 bg-warning/10 text-warning'
  },
  InProgress: {
    label: 'В процессе',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Booked: {
    label: 'Забронирована',
    className: 'border-info/30 bg-info/10 text-info'
  },
  Cancelled: {
    label: 'Отменена',
    className: 'border-default bg-elevated text-muted'
  },
  Closed: {
    label: 'Закрыта',
    className: 'border-success/30 bg-success/10 text-success'
  },
  Overdue: {
    label: 'Просрочена',
    className: 'border-error/30 bg-error/10 text-error'
  }
}
