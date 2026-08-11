import type {
  ClientStatus,
  SearchType,
  UserSource,
  UserTableFetchDTO
} from '#shared/types/admin/dto/user-table-fetch.dto'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { SCOPES } from '#shared/auth/scopes'

import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  SEARCH_DEBOUNCE_MS
} from '../constants/user-table'

type UserRoleFilter = UserTableFetchDTO['filters']['role']

export const useAdminUsersTableStore = defineStore('admin-users-table', () => {
  const page = ref(DEFAULT_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const searchType = ref<SearchType>('full-name')
  const rawSearchQuery = ref('')
  const debouncedSearchQuery = ref('')
  const roleFilter = ref<UserRoleFilter | null>(null)
  const sourceFilter = ref<UserSource | null>(null)
  const clientStatusFilter = ref<ClientStatus | null>(null)

  let searchTimeoutId: ReturnType<typeof setTimeout> | null = null

  const roleModel = computed({
    get: () => roleFilter.value ?? 'all',
    set: (value: string | number | null) => {
      roleFilter.value
        = value === SCOPES.ADMIN || value === SCOPES.USER
          ? value
          : null
      page.value = DEFAULT_PAGE
    }
  })

  const sourceModel = computed({
    get: () => sourceFilter.value ?? 'all',
    set: (value: string | number | null) => {
      sourceFilter.value = value === 'submit' || value === 'manual' ? value : null
      page.value = DEFAULT_PAGE
    }
  })

  const clientStatusModel = computed({
    get: () => clientStatusFilter.value ?? 'all',
    set: (value: string | number | null) => {
      clientStatusFilter.value = value === 'debtor' || value === 'debt-free' ? value : null
      page.value = DEFAULT_PAGE
    }
  })

  const pageSizeModel = computed({
    get: () => pageSize.value,
    set: (value: string | number | null) => {
      pageSize.value = typeof value === 'number' ? value : DEFAULT_PAGE_SIZE
      page.value = DEFAULT_PAGE
    }
  })

  const requestBody = computed<UserTableFetchDTO>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    ...(debouncedSearchQuery.value
      ? {
          search: {
            type: searchType.value,
            query: debouncedSearchQuery.value
          }
        }
      : {}),
    filters: {
      role: roleFilter.value,
      source: sourceFilter.value,
      status: clientStatusFilter.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(
      debouncedSearchQuery.value
      || roleFilter.value
      || sourceFilter.value
      || clientStatusFilter.value
      || pageSize.value !== DEFAULT_PAGE_SIZE
    )
  })

  function applySearchQuery(value: string) {
    rawSearchQuery.value = value

    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
    }

    searchTimeoutId = setTimeout(() => {
      debouncedSearchQuery.value = value.trim()
      page.value = DEFAULT_PAGE
    }, SEARCH_DEBOUNCE_MS)
  }

  function setSearchType(value: SearchType) {
    searchType.value = value
    page.value = DEFAULT_PAGE
  }

  function setPage(nextPage: number) {
    page.value = Math.max(DEFAULT_PAGE, nextPage)
  }

  function syncPageWithinBounds(pageCount: number) {
    page.value = Math.min(page.value, Math.max(DEFAULT_PAGE, pageCount))
  }

  function resetFilters() {
    searchType.value = 'full-name'
    rawSearchQuery.value = ''
    debouncedSearchQuery.value = ''
    roleFilter.value = null
    sourceFilter.value = null
    clientStatusFilter.value = null
    pageSize.value = DEFAULT_PAGE_SIZE
    page.value = DEFAULT_PAGE

    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
      searchTimeoutId = null
    }
  }

  function dispose() {
    if (searchTimeoutId) {
      clearTimeout(searchTimeoutId)
      searchTimeoutId = null
    }
  }

  return {
    page,
    pageSize,
    searchType,
    rawSearchQuery,
    debouncedSearchQuery,
    roleFilter,
    sourceFilter,
    clientStatusFilter,
    roleModel,
    sourceModel,
    clientStatusModel,
    pageSizeModel,
    requestBody,
    hasActiveFilters,
    applySearchQuery,
    setSearchType,
    setPage,
    syncPageWithinBounds,
    resetFilters,
    dispose
  }
})
