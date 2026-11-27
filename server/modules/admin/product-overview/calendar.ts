import type { ProductCalendarBooking, ProductCalendarBookingsResponse } from '#shared/types/admin/response/product-calendar.response'

import { prisma } from '#server/shared/prisma'

function fullName(name?: string | null, surname?: string | null, patronymic?: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ').trim()
}

export async function listProductCalendarBookings(
  productId: string,
  from: Date,
  to: Date
): Promise<ProductCalendarBookingsResponse> {
  const bookings = await prisma.booking.findMany({
    where: {
      status: {
        not: 'Cancelled'
      },
      startDate: {
        lt: to
      },
      endDate: {
        gte: from
      },
      items: {
        some: {
          productId
        }
      }
    },
    orderBy: {
      startDate: 'asc'
    },
    take: 200,
    select: {
      id: true,
      startDate: true,
      endDate: true,
      status: true,
      customerName: true,
      client: {
        select: {
          name: true,
          surname: true,
          patronymic: true
        }
      },
      items: {
        where: {
          productId
        },
        select: {
          quantity: true
        }
      }
    }
  })

  return {
    items: bookings.map(booking => ({
      id: booking.id,
      startDate: booking.startDate.toISOString(),
      endDate: booking.endDate.toISOString(),
      status: booking.status as ProductCalendarBooking['status'],
      customerName: booking.customerName || fullName(booking.client?.name, booking.client?.surname, booking.client?.patronymic) || 'Без имени',
      quantity: booking.items.reduce((total, item) => total + item.quantity, 0)
    }))
  }
}
