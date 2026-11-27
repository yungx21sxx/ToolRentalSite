import type { ProductCalendarBookingsResponse } from '#shared/types/admin/response/product-calendar.response'

import { listProductCalendarBookings } from '#server/modules/admin/product-overview/calendar'

export default defineEventHandler(async (event): Promise<ProductCalendarBookingsResponse> => {
  const productId = getRouterParam(event, 'uuid')?.trim()
  const query = getQuery(event)
  const from = new Date(String(query.from ?? ''))
  const to = new Date(String(query.to ?? ''))

  if (!productId || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите товар и период календаря.'
    })
  }

  return listProductCalendarBookings(productId, from, to)
})
