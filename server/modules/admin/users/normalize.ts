import type { NormalizedUserTableFetchDto } from '#server/modules/admin/users/types'
import type {
  ClientStatus,
  SearchType,
  UserSource,
  UsersTableSortDirection,
  UsersTableSortField,
  UsersTableSortingItemDto,
  UserTableFetchDTO
} from '#shared/types/admin/dto/user-table-fetch.dto'

import { SCOPES } from '#shared/auth/scopes'
import {
  DEFAULT_USERS_TABLE_SORTING,
  USERS_TABLE_SORT_FIELDS
} from '#shared/types/admin/dto/user-table-fetch.dto'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const allowedRoles = new Set<SCOPES>([SCOPES.ADMIN, SCOPES.USER, SCOPES.EMPLOYEE])
const allowedSearchTypes = new Set<SearchType>(['full-name', 'phone'])
const allowedSources = new Set<UserSource>(['submit', 'manual'])
const allowedClientStatuses = new Set<ClientStatus>(['debtor', 'debt-free'])
const allowedSortingFields = new Set<UsersTableSortField>(USERS_TABLE_SORT_FIELDS)
const allowedSortingDirections = new Set<UsersTableSortDirection>(['asc', 'desc'])

function cloneDefaultSorting(): UsersTableSortingItemDto[] {
  return DEFAULT_USERS_TABLE_SORTING.map(item => ({ ...item }))
}

function normalizePositiveInteger(
  value: number | null | undefined,
  fallback: number,
  minimum = 1,
  maximum = Number.POSITIVE_INFINITY
) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    return fallback
  }

  return Math.min(maximum, Math.max(minimum, Math.floor(value)))
}

function normalizeRole(value: SCOPES | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedRoles.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр роли.'
    })
  }

  return value
}

function normalizeSource(value: UserSource | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedSources.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр источника.'
    })
  }

  return value
}

function normalizeClientStatus(value: ClientStatus | null | undefined) {
  if (value == null) {
    return null
  }

  if (!allowedClientStatuses.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный фильтр статуса клиента.'
    })
  }

  return value
}

function normalizeSorting(
  sorting: UserTableFetchDTO['sorting'] | null | undefined
): UsersTableSortingItemDto[] {
  if (!Array.isArray(sorting) || !sorting.length) {
    return cloneDefaultSorting()
  }

  const normalizedSorting: UsersTableSortingItemDto[] = []
  const uniqueFields = new Set<UsersTableSortField>()

  for (const item of sorting) {
    if (!allowedSortingFields.has(item?.field)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное поле сортировки пользователей.'
      })
    }

    if (!allowedSortingDirections.has(item?.direction)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Указано некорректное направление сортировки пользователей.'
      })
    }

    if (uniqueFields.has(item.field)) {
      continue
    }

    uniqueFields.add(item.field)
    normalizedSorting.push({
      field: item.field,
      direction: item.direction
    })
  }

  return normalizedSorting.length ? normalizedSorting : cloneDefaultSorting()
}

function normalizeSearch(
  search: UserTableFetchDTO['search']
): NormalizedUserTableFetchDto['search'] {
  if (!search) {
    return undefined
  }

  if (!allowedSearchTypes.has(search.type)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный тип поиска.'
    })
  }

  const query = search.query?.trim()

  if (!query) {
    return undefined
  }

  return {
    type: search.type,
    query
  }
}

export function normalizeUserTableFetchDto(dto: UserTableFetchDTO): NormalizedUserTableFetchDto {
  return {
    page: normalizePositiveInteger(dto?.page, DEFAULT_PAGE),
    pageSize: normalizePositiveInteger(dto?.pageSize, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    sorting: normalizeSorting(dto?.sorting),
    search: normalizeSearch(dto?.search),
    filters: {
      role: normalizeRole(dto?.filters?.role),
      source: normalizeSource(dto?.filters?.source),
      status: normalizeClientStatus(dto?.filters?.status)
    }
  }
}
