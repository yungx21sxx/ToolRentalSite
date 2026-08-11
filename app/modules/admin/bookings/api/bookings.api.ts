import type { BookingsTableFetchDto } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminBookingTableResponse } from '#shared/types/admin/response/booking-table.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminBookingsTable(dto: BookingsTableFetchDto) {
  return apiFetch<AdminBookingTableResponse>('/api/admin/bookings', {
    method: 'POST',
    body: dto
  })
}
