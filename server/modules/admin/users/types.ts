import type { SCOPES } from '#shared/auth/scopes'
import type {
  ClientStatus,
  SearchType,
  UserSource,
  UsersTableSortingItemDto,
  UserTableFetchDTO
} from '#shared/types/admin/dto/user-table-fetch.dto'

export interface NormalizedUserTableSearch {
  type: SearchType
  query: string
}

export interface NormalizedUserTableFilters {
  role: SCOPES | null
  source: UserSource | null
  status: ClientStatus | null
}

export interface NormalizedUserTableFetchDto extends Omit<UserTableFetchDTO, 'search' | 'filters' | 'sorting'> {
  search?: NormalizedUserTableSearch
  filters: NormalizedUserTableFilters
  sorting: UsersTableSortingItemDto[]
}
