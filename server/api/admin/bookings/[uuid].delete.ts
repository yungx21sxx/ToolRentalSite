import { prisma } from '~~/server/shared/prisma'

export default defineEventHandler(async (event) => {
  const bookingId = getRouterParam(event, 'uuid')
  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: bookingId
    }
  })

  if (!existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена'
    })
  }

  await prisma.booking.delete({
    where: {
      id: bookingId
    }
  })

  return {
    message: 'Бронь удалена'
  }
})
