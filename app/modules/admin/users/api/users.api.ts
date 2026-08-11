import type { UserTableFetchDTO } from '#shared/types/admin/dto/user-table-fetch.dto'
import type { AdminUserInfoResponse } from '#shared/types/admin/response/user-info.response'
import type { AdminUserTableResponse } from '#shared/types/admin/response/user-table.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminUsersTable(dto: UserTableFetchDTO) {
  return apiFetch<AdminUserTableResponse>('/api/admin/users', {
    method: 'POST',
    body: dto
  })
}

export function fetchAdminUserInfo(userId: string) {
  return apiFetch<AdminUserInfoResponse>(`/api/admin/users/${userId}`)
}
