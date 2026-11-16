import type { LkPurchasesResponse } from '#shared/types/client/response/lk-purchase.response'

import { prisma } from '#server/shared/prisma'

interface SessionUser {
  id: string
}

export default defineEventHandler(async (event): Promise<LkPurchasesResponse> => {
  const user = event.context.user as SessionUser | undefined

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const saleOrders = await prisma.saleOrder.findMany({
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
      saleAmount: true,
      totalCost: true,
      saleTotalCost: true,
      deliveryCost: true,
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
          label: true,
          phone: true
        }
      },
      items: {
        select: {
          quantity: true,
          price: true,
          product: {
            select: {
              id: true,
              name: true,
              SKU: true,
              photo: true
            }
          }
        }
      }
    }
  })

  return {
    items: saleOrders.map((order) => {
      const items = order.items.map(({ quantity, price, product }) => ({
        productId: product.id,
        name: product.name,
        SKU: product.SKU ?? '',
        photo: product.photo,
        quantity,
        price,
        totalPrice: price * quantity
      }))

      return {
        id: order.id,
        status: order.status,
        type: order.type,
        createdAt: order.createdAt.toISOString(),
        totalAmount: items.reduce((total, item) => total + item.quantity, 0),
        saleAmount: order.saleAmount,
        totalCost: order.totalCost,
        saleTotalCost: order.saleTotalCost,
        deliveryCost: order.deliveryCost,
        comment: order.comment,
        deliveryAddress: order.deliveryAddress,
        pickupPoint: order.pickupPoint,
        items,
        extraServices: order.extraServices.map(service => ({
          name: service.name,
          price: service.price
        }))
      }
    })
  }
})
