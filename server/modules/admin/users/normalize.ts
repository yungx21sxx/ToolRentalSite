import type { NormalizedUserTableFetchDto } from '#server/modules/admin/users/types'
import type {
  ClientStatus,
  SearchType,
  UserSource,
  UserTableFetchDTO
} from '#shared/types/admin/dto/user-table-fetch.dto'
import { SCOPES } from '#shared/auth/scopes'

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

const allowedRoles = new Set<SCOPES>([SCOPES.ADMIN, SCOPES.USER])
const allowedSearchTypes = new Set<SearchType>(['full-name', 'phone'])
const allowedSources = new Set<UserSource>(['submit', 'manual'])
const allowedClientStatuses = new Set<ClientStatus>(['debtor', 'debt-free'])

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
    search: normalizeSearch(dto?.search),
    filters: {
      role: normalizeRole(dto?.filters?.role),
      source: normalizeSource(dto?.filters?.source),
      status: normalizeClientStatus(dto?.filters?.status)
    }
  }
}
