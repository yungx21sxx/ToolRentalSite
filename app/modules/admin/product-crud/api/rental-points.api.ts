import type {
  AdminCreateRentalPointDto,
  AdminDeleteRentalPointResponse,
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'

import { apiFetch } from '~/common/api/client'

export function createAdminRentalPointRequest(dto: AdminCreateRentalPointDto) {
  return apiFetch<AdminRentalPointResponse>('/api/admin/rental-points/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true
    }
  })
}

export function updateAdminRentalPointRequest(
  rentalPointId: string,
  dto: AdminCreateRentalPointDto
) {
  return apiFetch<AdminRentalPointResponse>(`/api/admin/rental-points/${rentalPointId}`, {
    method: 'PUT',
    body: dto,
    alerts: {
      error: true
    }
  })
}
export function deleteAdminRentalPointRequest(rentalPointId: string) {
  return apiFetch<AdminDeleteRentalPointResponse>(`/api/admin/rental-points/${rentalPointId}`, {
    method: 'DELETE',
    alerts: {
      error: true
    }
  })
}
