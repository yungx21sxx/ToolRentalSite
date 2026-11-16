import type { ProductAdminSummaryResponse } from '#shared/types/admin/response/product-admin-summary.response'

import { prisma } from '../../../../shared/prisma'

const ACTIVE_BOOKING_STATUSES = ['InProgress', 'Booked', 'Overdue']

function fullName(name?: string | null, surname?: string | null, patronymic?: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ').trim()
}

export default defineEventHandler(async (event): Promise<ProductAdminSummaryResponse> => {
  const productId = getRouterParam(event, 'uuid')?.trim()

  if (!productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const [bookingItems, saleItems] = await Promise.all([
    prisma.bookingItem.findMany({
      where: { productId },
      select: {
        quantity: true,
        booking: {
          select: {
            status: true,
            totalCost: true
          }
        }
      }
    }),
    prisma.saleOrderItem.findMany({
      where: { productId },
      orderBy: {
        saleOrder: {
          createdAt: 'desc'
        }
      },
      select: {
        quantity: true,
        price: true,
        saleOrder: {
          select: {
            id: true,
            createdAt: true,
            status: true,
            customerName: true,
            customerPhone: true,
            pickupPoint: {
              select: {
                label: true
              }
            },
            client: {
              select: {
                name: true,
                surname: true,
                patronymic: true,
                phone: true
              }
            }
          }
        }
      }
    })
  ])

  const rent = bookingItems.reduce((summary, item) => {
    summary.count += 1
    summary.quantity += item.quantity
    summary.revenue += item.booking.totalCost

    if (ACTIVE_BOOKING_STATUSES.includes(item.booking.status)) {
      summary.openCount += 1
    }

    if (item.booking.status === 'Closed') {
      summary.doneCount += 1
    }

    return summary
  }, {
    count: 0,
    quantity: 0,
    openCount: 0,
    doneCount: 0,
    revenue: 0
  })

  const sale = saleItems.reduce((summary, item) => {
    summary.count += 1
    summary.quantity += item.quantity
    summary.revenue += item.price * item.quantity

    if (item.saleOrder.status === 'SiteRequest') {
      summary.openCount += 1
    }

    if (item.saleOrder.status === 'Sold') {
      summary.doneCount += 1
    }

    return summary
  }, {
    count: 0,
    quantity: 0,
    openCount: 0,
    doneCount: 0,
    revenue: 0
  })

  return {
    rent,
    sale,
    saleOrders: saleItems.slice(0, 10).map((item) => {
      const clientName = fullName(item.saleOrder.client?.name, item.saleOrder.client?.surname, item.saleOrder.client?.patronymic)

      return {
        id: item.saleOrder.id,
        createdAt: item.saleOrder.createdAt.toISOString(),
        customerName: item.saleOrder.customerName || clientName || 'Без имени',
        phone: item.saleOrder.customerPhone || item.saleOrder.client?.phone || '—',
        pickupLabel: item.saleOrder.pickupPoint.label,
        status: item.saleOrder.status,
        quantity: item.quantity,
        amount: item.price * item.quantity
      }
    })
  }
})
