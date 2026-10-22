import type { LkOrdersResponse } from '#shared/types/client/response/lk-order.response'

import { prisma } from '#server/shared/prisma'

const DAY_IN_MS = 1000 * 60 * 60 * 24

interface SessionUser {
  id: string
}

export default defineEventHandler(async (event): Promise<LkOrdersResponse> => {
  const user = event.context.user as SessionUser | undefined

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const bookings = await prisma.booking.findMany({
    where: {
      clientId: user.id
    },
    orderBy: {
      createdAt: 'desc'
    },
    select: {
      id: true,
      status: true,
      type: true,
      createdAt: true,
      startDate: true,
      endDate: true,
      saleAmount: true,
      totalCost: true,
      saleTotalCost: true,
      deposit: true,
      comment: true,
      deliveryAddress: true,
      extraServices: {
        select: {
          name: true,
          price: true
        },
        orderBy: {
          name: 'asc'
        }
      },
      pickupPoint: {
        select: {
          id: true,
          address: true,
          phone: true
        }
      },
      items: {
        select: {
          quantity: true,
          product: {
            select: {
              id: true,
              name: true,
              SKU: true,
              photo: true,
              dailyPrice: true,
              deposit: true
            }
          }
        }
      }
    }
  })

  return {
    items: bookings.map((booking) => {
      const rentalDays = Math.max(
        1,
        Math.ceil((booking.endDate.getTime() - booking.startDate.getTime()) / DAY_IN_MS)
      )
      const items = booking.items.map(({ quantity, product }) => ({
        productId: product.id,
        name: product.name,
        SKU: product.SKU ?? '',
        photo: product.photo,
        quantity,
        dailyPrice: product.dailyPrice,
        deposit: product.deposit,
        totalPrice: product.dailyPrice * rentalDays * quantity,
        totalDeposit: product.deposit * quantity
      }))

      return {
        id: booking.id,
        status: booking.status,
        type: booking.type,
        createdAt: booking.createdAt.toISOString(),
        startDate: booking.startDate.toISOString(),
        endDate: booking.endDate.toISOString(),
        rentalDays,
        totalAmount: items.reduce((total, item) => total + item.quantity, 0),
        saleAmount: booking.saleAmount,
        totalCost: booking.totalCost,
        saleTotalCost: booking.saleTotalCost,
        totalDeposit: booking.deposit,
        comment: booking.comment,
        deliveryAddress: booking.deliveryAddress,
        pickupPoint: booking.pickupPoint,
        items,
        extraServices: booking.extraServices.map(service => ({
          name: service.name,
          price: service.price
        }))
      }
    })
  }
})
