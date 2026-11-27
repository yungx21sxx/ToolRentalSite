import { returnBookingDeposit } from '#server/modules/admin/booking-deposit/service'

export default defineEventHandler(async (event) => {
  const bookingId = getRouterParam(event, 'uuid')?.trim()

  if (!bookingId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор брони.'
    })
  }

  return returnBookingDeposit(bookingId, event.context.user?.id ?? null)
})
