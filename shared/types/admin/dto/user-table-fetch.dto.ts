import type { SCOPES } from '#shared/auth/scopes'

export type SearchType = 'full-name' | 'phone'
export type SortParam = 'ask' | 'desk'
// как был создан пользователь, submit через сайт, manual вручную
export type UserSource = 'submit' | 'manual'
// должник или нет
export type ClientStatus = 'debtor' | 'debt-free'

export interface UserTableFetchDTO {
  page: number
  pageSize: number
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
