import type {
  NormalizedCreateSaleOrderPayload,
  NormalizedEditSaleOrderPayload
} from '#server/modules/admin/sale-order-crud/normalize'
import type { SaleOrderStatus as SharedSaleOrderStatus } from '#shared/enums/sale-orders'
import type {
  AdminSaleOrderFormOrder,
  AdminSaleOrderFormResponse,
  AdminSaleOrderUpsertResponse
} from '#shared/types/admin/sale-order-crud'
import type { Prisma, SaleOrderStatus as PrismaSaleOrderStatus } from '../../../../prisma/generated/client'

import { formatActivityStatusChange, writeActivityLog } from '#server/modules/admin/activity-log/service'
import { prisma } from '#server/shared/prisma'
import { calculateBookingSaleTotalCost } from '#shared/utils/booking-pricing'

function buildFullName(name?: string | null, surname?: string | null, patronymic?: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ').trim()
}

export async function getAdminSaleOrderFormData(saleOrderId?: string): Promise<AdminSaleOrderFormResponse> {
  const [rentalPoints, extraServices] = await Promise.all([
    prisma.rentalPoint.findMany({
      select: {
        id: true,
        label: true
      },
      orderBy: {
        label: 'asc'
      }
    }),
    prisma.extraService.findMany({
      select: {
        id: true,
        name: true,
        price: true
      },
      orderBy: {
        name: 'asc'
      }
    })
  ])

  return {
    rentalPoints: rentalPoints.map(rentalPoint => ({
      value: rentalPoint.id,
      label: rentalPoint.label
    })),
    extraServices: extraServices.map(service => ({
      id: service.id,
      name: service.name,
      price: service.price,
      label: `${service.name} — ${service.price} ₽`
    })),
    saleOrder: saleOrderId ? await loadSaleOrderFormOrder(saleOrderId) : null
  }
}

async function loadSaleOrderFormOrder(saleOrderId: string): Promise<AdminSaleOrderFormOrder> {
  const saleOrder = await prisma.saleOrder.findUnique({
    where: {
      id: saleOrderId
    },
    select: {
      id: true,
      type: true,
      pickupPointId: true,
      deliveryAddress: true,
      deliveryCost: true,
      status: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      comment: true,
      saleAmount: true,
      totalCost: true,
      saleTotalCost: true,
      client: {
        select: {
          id: true,
          name: true,
          surname: true,
          patronymic: true
        }
      },
      extraServices: {
        select: {
          id: true
        }
      },
      items: {
        select: {
          productId: true,
          quantity: true,
          price: true,
          product: {
            select: {
              name: true,
              SKU: true,
              availableIn: {
                where: {
                  saleActive: true
                },
                select: {
                  rentalPointId: true,
                  saleStock: true,
                  saleActive: true,
                  rentalPoint: {
                    select: {
                      label: true
                    }
                  }
                },
                orderBy: {
                  rentalPoint: {
                    label: 'asc'
                  }
                }
              }
            }
          }
        },
        orderBy: {
          product: {
            name: 'asc'
          }
        }
      }
    }
  })

  if (!saleOrder) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Продажа не найдена.'
    })
  }

  const clientFullName = saleOrder.client
    ? buildFullName(saleOrder.client.name, saleOrder.client.surname, saleOrder.client.patronymic)
    : (saleOrder.customerName ?? '')

  return {
    id: saleOrder.id,
    orderType: saleOrder.type === 'Delivery' ? 'delivery' : 'self-pickup',
    pickupPointId: saleOrder.pickupPointId,
    deliveryAddress: saleOrder.deliveryAddress ?? '',
    deliveryCost: saleOrder.deliveryCost,
    status: saleOrder.status as SharedSaleOrderStatus,
    clientId: saleOrder.client?.id ?? '',
    clientFullName,
    customerFirstName: saleOrder.client?.name ?? saleOrder.customerName ?? '',
    customerSurname: saleOrder.client?.surname ?? '',
    customerPatronymic: saleOrder.client?.patronymic ?? '',
    customerPhone: saleOrder.customerPhone ?? '',
    customerEmail: saleOrder.customerEmail ?? '',
    comment: saleOrder.comment ?? '',
    saleAmount: saleOrder.saleAmount,
    totalCost: saleOrder.totalCost,
    saleTotalCost: saleOrder.saleTotalCost,
    extraServiceIds: saleOrder.extraServices.map(service => service.id),
    items: saleOrder.items.map((item) => {
      const point = item.product.availableIn.find(row => row.rentalPointId === saleOrder.pickupPointId)

      return {
        productId: item.productId,
        productName: item.product.name,
        productSKU: item.product.SKU ?? '',
        quantity: item.quantity,
        salePrice: item.price,
        saleStock: point?.saleActive ? point.saleStock : 0,
        salePoints: item.product.availableIn.map(row => ({
          rentalPointId: row.rentalPointId,
          label: row.rentalPoint.label,
          saleStock: row.saleStock
        }))
      }
    })
  }
}

type SaleStockClient = Pick<Prisma.TransactionClient, 'product' | 'productRentalPoint'>

function pointSaleStock(point: { saleStock: number, saleActive: boolean } | undefined) {
  return point?.saleActive ? point.saleStock : 0
}

async function changePointSaleStock(
  tx: SaleStockClient,
  productId: string,
  rentalPointId: string,
  delta: number
) {
  if (delta === 0) {
    return
  }

  const amount = Math.abs(delta)
  const saleStock = delta > 0
    ? { increment: amount }
    : { decrement: amount }

  if (delta > 0) {
    await tx.productRentalPoint.upsert({
      where: {
        productId_rentalPointId: {
          productId,
          rentalPointId
        }
      },
      create: {
        productId,
        rentalPointId,
        stockQuantity: 0,
        isActive: false,
        saleStock: amount,
        saleActive: true
      },
      update: {
        saleStock
      }
    })
  } else {
    await tx.productRentalPoint.update({
      where: {
        productId_rentalPointId: {
          productId,
          rentalPointId
        }
      },
      data: {
        saleStock
      }
    })
  }

  await tx.product.update({
    where: {
      id: productId
    },
    data: {
      saleStock
    }
  })
}

export async function getSalePointStocks(pickupPointId: string, productIds: string[]) {
  const uniqueProductIds = [...new Set(productIds.filter(Boolean))]
  const rows = uniqueProductIds.length
    ? await prisma.productRentalPoint.findMany({
        where: {
          rentalPointId: pickupPointId,
          productId: {
            in: uniqueProductIds
          }
        },
        select: {
          productId: true,
          saleStock: true,
          saleActive: true
        }
      })
    : []
  const stocks = new Map(rows.map(row => [row.productId, pointSaleStock(row)]))

  return uniqueProductIds.map(productId => ({
    productId,
    saleStock: stocks.get(productId) ?? 0
  }))
}

async function saveAdminSaleOrder(
  payload: NormalizedCreateSaleOrderPayload,
  saleOrderId: string | null,
  reservedQuantities: Map<string, number>,
  actorId: string | null,
  previousPickupPointId: string | null
): Promise<AdminSaleOrderUpsertResponse> {
  const pickupPoint = await prisma.rentalPoint.findUnique({
    where: {
      id: payload.pickupPointId
    },
    select: {
      id: true
    }
  })

  if (!pickupPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Пункт выдачи не найден.'
    })
  }

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: payload.items.map(item => item.productId)
      }
    },
    select: {
      id: true,
      name: true,
      forSale: true,
      salePrice: true
    }
  })
  const pointRows = await prisma.productRentalPoint.findMany({
    where: {
      rentalPointId: payload.pickupPointId,
      productId: {
        in: payload.items.map(item => item.productId)
      }
    },
    select: {
      productId: true,
      saleStock: true,
      saleActive: true
    }
  })
  const pointsByProduct = new Map(pointRows.map(row => [row.productId, row]))
  const samePoint = previousPickupPointId === payload.pickupPointId
  const productsById = new Map(products.map(product => [product.id, product]))
  const lineItems = payload.items.map((item) => {
    const product = productsById.get(item.productId)

    if (!product || !product.forSale) {
      throw createError({
        statusCode: 400,
        statusMessage: 'В продажу можно добавить только товары, доступные для продажи.'
      })
    }

    const reserved = samePoint ? (reservedQuantities.get(product.id) ?? 0) : 0
    const available = pointSaleStock(pointsByProduct.get(product.id)) + reserved

    if (item.quantity > available) {
      throw createError({
        statusCode: 400,
        statusMessage: `Для «${product.name}» в выбранном пункте доступно ${available} шт.`
      })
    }

    return {
      productId: product.id,
      quantity: item.quantity,
      price: item.price
    }
  })
  const extraServiceIds = new Set(payload.extraServiceIds)

  for (const service of payload.newExtraServices) {
    const saved = await prisma.extraService.upsert({
      where: {
        name: service.name
      },
      update: {
        price: service.price
      },
      create: {
        name: service.name,
        price: service.price
      },
      select: {
        id: true
      }
    })

    extraServiceIds.add(saved.id)
  }

  const selectedExtraServices = extraServiceIds.size
    ? await prisma.extraService.findMany({
        where: {
          id: {
            in: [...extraServiceIds]
          }
        },
        select: {
          id: true,
          price: true
        }
      })
    : []

  if (selectedExtraServices.length !== extraServiceIds.size) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Одна из выбранных доп. услуг не найдена.'
    })
  }

  const itemsTotal = lineItems.reduce((total, item) => total + (item.price * item.quantity), 0)
  const extraServicesTotal = selectedExtraServices.reduce((total, service) => total + service.price, 0)
  const calculatedTotal = itemsTotal + extraServicesTotal
  const totalCost = Number.isFinite(payload.totalCost) && payload.totalCost >= 0
    ? Math.round(payload.totalCost)
    : calculatedTotal
  const saleTotalCost = Math.min(
    totalCost,
    Math.max(0, Math.round(Number(payload.saleTotalCost) || calculateBookingSaleTotalCost(totalCost, payload.saleAmount)))
  )

  let clientId: string | null = null
  let customerName = payload.customerName
  let customerPhone = payload.customerPhone
  let customerEmail = payload.customerEmail

  if (payload.clientId) {
    const client = await prisma.user.findUnique({
      where: {
        id: payload.clientId
      },
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        phone: true,
        email: true
      }
    })

    if (!client) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Выбранный пользователь не найден.'
      })
    }

    clientId = client.id
    customerName = customerName ?? (buildFullName(client.name, client.surname, client.patronymic) || null)
    customerPhone = customerPhone ?? client.phone
    customerEmail = customerEmail ?? client.email
  }

  const orderData = {
    pickupPointId: payload.pickupPointId,
    type: payload.orderType === 'delivery' ? 'Delivery' as const : 'SelfPickup' as const,
    deliveryAddress: payload.deliveryAddress,
    deliveryCost: payload.deliveryCost,
    status: payload.status as PrismaSaleOrderStatus,
    clientId,
    customerName,
    customerPhone,
    customerEmail,
    comment: payload.comment,
    totalCost,
    saleAmount: payload.saleAmount,
    saleTotalCost
  }
  const extraServiceLinks = selectedExtraServices.map(service => ({
    id: service.id
  }))
  const saleOrder = await prisma.$transaction(async (tx) => {
    if (previousPickupPointId) {
      for (const [productId, quantity] of reservedQuantities) {
        await changePointSaleStock(tx, productId, previousPickupPointId, quantity)
      }
    }

    for (const item of lineItems) {
      await changePointSaleStock(tx, item.productId, payload.pickupPointId, -item.quantity)
    }

    const saleLabel = customerName || customerPhone || 'Продажа'

    if (!saleOrderId) {
      const created = await tx.saleOrder.create({
        data: {
          ...orderData,
          administratedById: actorId,
          items: {
            create: lineItems
          },
          extraServices: {
            connect: extraServiceLinks
          }
        },
        select: {
          id: true
        }
      })

      await writeActivityLog(tx, {
        actorId,
        action: 'Create',
        entityType: 'SaleOrder',
        entityId: created.id,
        entityLabel: saleLabel,
        summary: `Создана продажа «${saleLabel}»`
      })

      return created
    }

    const current = await tx.saleOrder.findUnique({
      where: {
        id: saleOrderId
      },
      select: {
        status: true
      }
    })
    const updated = await tx.saleOrder.update({
      where: {
        id: saleOrderId
      },
      data: {
        ...orderData,
        items: {
          deleteMany: {},
          create: lineItems
        },
        extraServices: {
          set: extraServiceLinks
        }
      },
      select: {
        id: true
      }
    })
    const statusChanged = current != null && current.status !== orderData.status

    await writeActivityLog(tx, {
      actorId,
      action: statusChanged ? 'StatusChange' : 'Update',
      entityType: 'SaleOrder',
      entityId: updated.id,
      entityLabel: saleLabel,
      previousStatus: statusChanged ? current?.status : null,
      nextStatus: statusChanged ? orderData.status : null,
      summary: statusChanged
        ? formatActivityStatusChange('SaleOrder', current?.status, orderData.status)
        : `Изменена продажа «${saleLabel}»`
    })

    return updated
  })

  return {
    id: saleOrder.id
  }
}

export async function createAdminSaleOrder(
  payload: NormalizedCreateSaleOrderPayload,
  actorId: string | null
): Promise<AdminSaleOrderUpsertResponse> {
  return saveAdminSaleOrder(payload, null, new Map(), actorId, null)
}

export async function updateAdminSaleOrder(
  payload: NormalizedEditSaleOrderPayload,
  actorId: string | null
): Promise<AdminSaleOrderUpsertResponse> {
  const existing = await prisma.saleOrder.findUnique({
    where: {
      id: payload.id
    },
    select: {
      id: true,
      pickupPointId: true,
      items: {
        select: {
          productId: true,
          quantity: true
        }
      }
    }
  })

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Продажа не найдена.'
    })
  }

  return saveAdminSaleOrder(
    payload,
    existing.id,
    new Map(existing.items.map(item => [item.productId, item.quantity])),
    actorId,
    existing.pickupPointId
  )
}
