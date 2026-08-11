import type { BookingsProductTableFetchDTO } from '#shared/types/admin/dto/bookings-table-fetch.dto'
import type { AdminProductBookingTableResponse } from '#shared/types/admin/response/booking-table.response'

import { normalizeBookingsProductTableFetchDto } from '#server/modules/admin/bookings/normalize'
import { getAdminProductBookingsTable } from '#server/modules/admin/bookings/service'

export default defineEventHandler(async (event): Promise<AdminProductBookingTableResponse> => {
  const dto = await readBody<BookingsProductTableFetchDTO>(event)
  const normalizedDto = normalizeBookingsProductTableFetchDto(dto)

  return getAdminProductBookingsTable(normalizedDto)
})
