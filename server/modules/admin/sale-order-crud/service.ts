import type {
  NormalizedCreateSaleOrderPayload,
  NormalizedEditSaleOrderPayload
} from '#server/modules/admin/sale-order-crud/normalize'
import type {
  AdminSaleOrderFormOrder,
  AdminSaleOrderFormResponse,
  AdminSaleOrderUpsertResponse
} from '#shared/types/admin/sale-order-crud'
import type { SaleOrderStatus as SharedSaleOrderStatus } from '#shared/enums/sale-orders'
import type { SaleOrderStatus as PrismaSaleOrderStatus } from '../../../../prisma/generated/client'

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
        address: true
      },
      orderBy: {
        address: 'asc'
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
      label: rentalPoint.address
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
              saleStock: true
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
    items: saleOrder.items.map(item => ({
      productId: item.productId,
      productName: item.product.name,
      productSKU: item.product.SKU ?? '',
      quantity: item.quantity,
      salePrice: item.price,
      saleStock: item.product.saleStock + item.quantity
    }))
  }
}

async function saveAdminSaleOrder(
  payload: NormalizedCreateSaleOrderPayload,
  saleOrderId: string | null,
  reservedQuantities: Map<string, number>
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
      salePrice: true,
      saleStock: true
    }
  })
  const productsById = new Map(products.map(product => [product.id, product]))
  const lineItems = payload.items.map((item) => {
    const product = productsById.get(item.productId)

    if (!product || !product.forSale) {
      throw createError({
        statusCode: 400,
        statusMessage: 'В продажу можно добавить только товары, доступные для продажи.'
      })
    }

    const available = product.saleStock + (reservedQuantities.get(product.id) ?? 0)

    if (item.quantity > available) {
      throw createError({
        statusCode: 400,
        statusMessage: `Для «${product.name}» доступно ${available} шт.`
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
    const nextProductIds = new Set(lineItems.map(item => item.productId))

    for (const [productId, quantity] of reservedQuantities) {
      if (nextProductIds.has(productId)) {
        continue
      }

      await tx.product.update({
        where: {
          id: productId
        },
        data: {
          saleStock: {
            increment: quantity
          }
        }
      })
    }

    for (const item of lineItems) {
      const delta = item.quantity - (reservedQuantities.get(item.productId) ?? 0)

      if (delta === 0) {
        continue
      }

      await tx.product.update({
        where: {
          id: item.productId
        },
        data: {
          saleStock: {
            decrement: delta
          }
        }
      })
    }

    if (!saleOrderId) {
      return tx.saleOrder.create({
        data: {
          ...orderData,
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
    }

    return tx.saleOrder.update({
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
  })

  return {
    id: saleOrder.id
  }
}

export async function createAdminSaleOrder(
  payload: NormalizedCreateSaleOrderPayload
): Promise<AdminSaleOrderUpsertResponse> {
  return saveAdminSaleOrder(payload, null, new Map())
}

export async function updateAdminSaleOrder(
  payload: NormalizedEditSaleOrderPayload
): Promise<AdminSaleOrderUpsertResponse> {
  const existing = await prisma.saleOrder.findUnique({
    where: {
      id: payload.id
    },
    select: {
      id: true,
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
    new Map(existing.items.map(item => [item.productId, item.quantity]))
  )
}
