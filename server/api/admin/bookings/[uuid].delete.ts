import { deleteAdminBooking } from '#server/modules/admin/booking-crud/service'

export default defineEventHandler(async (event) => {
  const bookingId = getRouterParam(event, 'uuid')
  const sessionUser = event.context.user

  return deleteAdminBooking(bookingId ?? '', sessionUser?.id ?? null)
})
