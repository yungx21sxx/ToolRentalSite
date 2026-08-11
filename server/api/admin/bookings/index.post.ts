import type { BookingsTableFetchDto } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminBookingTableResponse } from '#shared/types/admin/response/booking-table.response'

import { normalizeBookingsTableFetchDto } from '#server/modules/admin/bookings/normalize'
import { getAdminBookingsTable } from '#server/modules/admin/bookings/service'

export default defineEventHandler(async (event): Promise<AdminBookingTableResponse> => {
  const dto = await readBody<BookingsTableFetchDto>(event)
  const normalizedDto = normalizeBookingsTableFetchDto(dto)

  return getAdminBookingsTable(normalizedDto)
})
