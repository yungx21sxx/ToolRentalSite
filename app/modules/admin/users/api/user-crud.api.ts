import type {
  AdminCreateUserDto,
  AdminEditUserDto,
  AdminUserFormResponse,
  AdminUserUpsertResponse
} from '#shared/types/admin/user-crud'

import { apiFetch } from '~/common/api/client'

export function fetchAdminUserForm(userId?: string) {
  return apiFetch<AdminUserFormResponse>('/api/admin/users/form', {
    query: userId ? { id: userId } : undefined
  })
}

export function createAdminUserRequest(dto: AdminCreateUserDto) {
  return apiFetch<AdminUserUpsertResponse>('/api/admin/users/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Пользователь создан.'
  })
}

export function updateAdminUserRequest(dto: AdminEditUserDto) {
  return apiFetch<AdminUserUpsertResponse>('/api/admin/users/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Изменения сохранены.'
  })
}
