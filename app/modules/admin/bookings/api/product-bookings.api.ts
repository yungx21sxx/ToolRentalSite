import type { BookingsProductTableFetchDTO } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminProductBookingTableResponse } from '#shared/types/admin/response/booking-table.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminProductBookingsTable(dto: BookingsProductTableFetchDTO) {
  return apiFetch<AdminProductBookingTableResponse>('/api/admin/product/bookings', {
    method: 'POST',
    body: dto
  })
}
