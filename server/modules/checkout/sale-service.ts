import type {
  CreateCheckoutSaleOrderParams,
  ShopCheckoutResponse
} from '#server/modules/checkout/types'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { ShopCheckoutDto } from '#shared/types/client/dto/shop-checkout.dto'

import { buildCustomerName, normalizeOptionalCoordinate } from '#server/modules/checkout/normalize'
import { resolveBookingClient } from '#server/modules/checkout/service'
import { sendTelegramSaleOrderNotification } from '#server/modules/telegram/service'
import { calculateDeliveryCost } from '#server/modules/ymaps/service'
import { prisma } from '#server/shared/prisma'

interface NormalizedShopCheckoutItem {
  productId: string
  amount: number
}

interface NormalizedShopCheckoutPayload {
  items: NormalizedShopCheckoutItem[]
  orderType: OrderType
  rentalPointId: string | null
  deliveryAddress: string | null
  deliveryLongitude: number | null
  deliveryLatitude: number | null
  name: string
  surname: string | null
  email: string
  phone: string
  comment: string | null
}

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

function normalizeNullableString(value: string | null | undefined) {
  return value?.trim() || null
}

function normalizeEmail(value: string | null | undefined) {
  return normalizeNullableString(value)?.toLowerCase() ?? null
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)
}

function validatePhone(phone: string) {
  return /^\+7\d{10}$/.test(phone)
}

function normalizeShopCheckoutPayload(dto: ShopCheckoutDto): NormalizedShopCheckoutPayload {
  const orderType: OrderType = dto.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const name = normalizeNullableString(dto.name)
  const surname = normalizeNullableString(dto.surname)
  const email = normalizeEmail(dto.email)
  const phone = normalizeNullableString(dto.phone)
  const comment = normalizeNullableString(dto.comment)
  const rentalPointId = normalizeNullableString(dto.rentalPointId)
  const deliveryAddress = normalizeNullableString(dto.deliveryAddress)
  const deliveryLongitude = normalizeOptionalCoordinate(dto.deliveryLongitude)
  const deliveryLatitude = normalizeOptionalCoordinate(dto.deliveryLatitude)

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Имя обязательно для оформления заказа.'
    })
  }

  if (!email || !validateEmail(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректную почту для оформления заказа.'
    })
  }

  if (!phone || !validatePhone(phone)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректный номер телефона в формате +7XXXXXXXXXX.'
    })
  }

  if (orderType === 'self-pickup' && !rentalPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите пункт выдачи перед оформлением заказа.'
    })
  }

  if (
    orderType === 'delivery'
    && (
      !deliveryAddress
      || deliveryLongitude === null
      || deliveryLatitude === null
    )
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите адрес доставки перед оформлением заказа.'
    })
  }

  const aggregatedItems = new Map<string, number>()

  for (const item of dto.items ?? []) {
    const productId = item.slug?.trim()

    if (!productId) {
      continue
    }

    aggregatedItems.set(
      productId,
      (aggregatedItems.get(productId) ?? 0) + normalizePositiveInteger(item.amount, 1)
    )
  }

  const items = Array.from(aggregatedItems.entries()).map(([productId, amount]) => ({
    productId,
    amount
  }))

  if (!items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Корзина пуста. Добавьте товары перед оформлением заказа.'
    })
  }

  return {
    items,
    orderType,
    rentalPointId,
    deliveryAddress,
    deliveryLongitude,
    deliveryLatitude,
    name,
    surname,
    email,
    phone,
    comment
  }
}

export async function createCheckoutSaleOrder({
  dto,
  sessionUserId
}: CreateCheckoutSaleOrderParams): Promise<ShopCheckoutResponse> {
  const payload = normalizeShopCheckoutPayload(dto)
  let pickupPointId = payload.rentalPointId
  let deliveryCost = 0

  if (payload.orderType === 'delivery') {
    if (payload.deliveryLongitude === null || payload.deliveryLatitude === null) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Укажите адрес доставки перед оформлением заказа.'
      })
    }

    const quote = await calculateDeliveryCost({
      longitude: payload.deliveryLongitude,
      latitude: payload.deliveryLatitude
    })

    pickupPointId = quote.rentalPointId
    deliveryCost = Math.round(quote.cost)
  }

  if (!pickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось определить пункт выдачи для оформления заказа.'
    })
  }

  const rentalPoint = await prisma.rentalPoint.findUnique({
    where: {
      id: pickupPointId
    },
      select: {
      id: true,
      label: true
    }
  })

  if (!rentalPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт выдачи не найден.'
    })
  }

  const { clientId, createdTemporaryUser } = await resolveBookingClient({
    sessionUserId,
    name: payload.name,
    surname: payload.surname,
    email: payload.email,
    phone: payload.phone,
    comment: payload.comment
  })

  const productIds = payload.items.map(item => item.productId)
  const selectedPickupPointId = pickupPointId
  const saleOrder = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: {
        id: {
          in: productIds
        }
      },
      select: {
        id: true,
        name: true,
        SKU: true,
        forSale: true,
        salePrice: true
      }
    })
    const pointStocks = await tx.productRentalPoint.findMany({
      where: {
        rentalPointId: selectedPickupPointId,
        productId: {
          in: productIds
        },
        saleActive: true
      },
      select: {
        productId: true,
        saleStock: true
      }
    })
    const saleStockByProduct = new Map(pointStocks.map(point => [point.productId, point.saleStock]))
    const productsById = new Map(products.map(product => [product.id, product]))
    const missingProductIds = productIds.filter(productId => !productsById.has(productId))

    if (missingProductIds.length) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некоторые товары из корзины больше недоступны. Обновите корзину перед оформлением.'
      })
    }

    const lineItems = payload.items.map((item) => {
      const product = productsById.get(item.productId)

      if (!product || !product.forSale) {
        throw createError({
          statusCode: 400,
          statusMessage: 'В заказ можно добавить только товары, доступные для покупки.'
        })
      }

      const saleStock = saleStockByProduct.get(product.id) ?? 0

      if (saleStock < item.amount) {
        throw createError({
          statusCode: 400,
          statusMessage: `Для «${product.name}» в выбранном пункте доступно ${saleStock} шт.`
        })
      }

      return {
        productId: product.id,
        quantity: item.amount,
        price: product.salePrice,
        name: product.name,
        sku: product.SKU ?? product.id
      }
    })

    const totalCost = lineItems.reduce((total, item) => total + (item.price * item.quantity), 0)

    const created = await tx.saleOrder.create({
      data: {
        clientId,
        pickupPointId,
        status: 'SiteRequest',
        type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
        deliveryAddress: payload.deliveryAddress,
        deliveryCost,
        totalCost,
        saleAmount: 0,
        saleTotalCost: totalCost,
        comment: payload.comment,
        customerName: buildCustomerName(payload.name, payload.surname),
        customerPhone: payload.phone,
        customerEmail: payload.email,
        items: {
          create: lineItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price
          }))
        }
      },
      select: {
        id: true,
        clientId: true,
        status: true
      }
    })

    return {
      order: created,
      totalCost,
      items: lineItems
    }
  })

  try {
    await sendTelegramSaleOrderNotification({
      saleOrderId: saleOrder.order.id,
      customerName: buildCustomerName(payload.name, payload.surname) || payload.name,
      email: payload.email,
      phone: payload.phone,
      orderType: payload.orderType,
      deliveryAddress: payload.deliveryAddress,
      pickupPointAddress: rentalPoint.label,
      totalCost: saleOrder.totalCost,
      comment: payload.comment,
      items: saleOrder.items.map(item => ({
        name: item.name,
        sku: item.sku,
        quantity: item.quantity,
        price: item.price
      }))
    })
  } catch (error) {
    console.error('[telegram] Failed to send sale order notification', error)
  }

  return {
    saleOrderId: saleOrder.order.id,
    status: saleOrder.order.status,
    clientId: saleOrder.order.clientId,
    createdTemporaryUser
  }
}
