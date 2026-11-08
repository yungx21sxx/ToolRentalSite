import type { SCOPES } from '#shared/auth/scopes'

export type SearchType = 'full-name' | 'phone'
export type SortParam = 'ask' | 'desk'
// как был создан пользователь, submit через сайт, manual вручную
export type UserSource = 'submit' | 'manual'
// должник или нет
export type ClientStatus = 'debtor' | 'debt-free'

export const USERS_TABLE_SORT_FIELDS = [
  'createdAt',
  'debtAmount',
  'bookingsCount',
  'revenue',
  'purchasesAmount'
] as const

export type UsersTableSortField = typeof USERS_TABLE_SORT_FIELDS[number]
export type UsersTableSortDirection = 'asc' | 'desc'

export interface UsersTableSortingItemDto {
  field: UsersTableSortField
  direction: UsersTableSortDirection
}

export const DEFAULT_USERS_TABLE_SORTING: UsersTableSortingItemDto[] = [
  {
    field: 'createdAt',
    direction: 'desc'
  }
]

export interface UserTableFetchDTO {
  page: number
  pageSize: number
  sorting?: UsersTableSortingItemDto[]
  search?: {
    // параметр поиска
    type: SearchType
    // поисковый запрос
    query: string
  }
  filters: {
    // фильтр по роли
    role: SCOPES | null
    // фильтр по источни создания
    source: UserSource | null
    // фильтр по статусу клиента
    status: ClientStatus | null
  }
}
