import type {
  AdminBookingFormResponse,
  AdminBookingUpsertResponse,
  AdminCreateBookingDto,
  AdminEditBookingDto
} from '#shared/types/admin/booking-crud'

import { apiFetch } from '~/common/api/client'

export function fetchAdminBookingForm(bookingId?: string) {
  return apiFetch<AdminBookingFormResponse>('/api/admin/bookings/form', {
    query: bookingId ? { id: bookingId } : undefined
  })
}

export function createAdminBookingRequest(dto: AdminCreateBookingDto) {
  return apiFetch<AdminBookingUpsertResponse>('/api/admin/bookings/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Бронь создана.'
  })
}

export function updateAdminBookingRequest(dto: AdminEditBookingDto) {
  return apiFetch<AdminBookingUpsertResponse>('/api/admin/bookings/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Изменения сохранены.'
  })
}

export function deleteAdminBookingRequest(bookingId: string) {
  const dto = {
    id: bookingId
  }
  return apiFetch<AdminBookingUpsertResponse>(`/api/admin/bookings/${bookingId}`, {
    method: 'DELETE',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Бронь удалена.'
  })
}
