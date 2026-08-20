import type {
  CheckoutResponse,
  CreateCheckoutBookingParams,
  ResolveBookingClientParams
} from '#server/modules/checkout/types'

import { buildCustomerName, normalizeCheckoutPayload } from '#server/modules/checkout/normalize'
import { sendTelegramBookingNotification } from '#server/modules/telegram/service'
import { prisma } from '#server/shared/prisma'
import { getConfirmedBookingsByProductIds } from '#server/utils/booking-availability'
import { DEFAULT_RENTAL_POINT_ID } from '#shared/config/rental-points'

async function resolveBookingClient(params: ResolveBookingClientParams) {
  if (params.sessionUserId) {
    return {
      clientId: params.sessionUserId,
      createdTemporaryUser: false
    }
  }

  const [userByEmail, userByPhone] = await Promise.all([
    prisma.user.findUnique({
      where: {
        email: params.email
      },
      select: {
        id: true
      }
    }),
    prisma.user.findUnique({
      where: {
        phone: params.phone
      },
      select: {
        id: true
      }
    })
  ])

  if (userByEmail && userByPhone && userByEmail.id !== userByPhone.id) {
    return {
      clientId: null,
      createdTemporaryUser: false
    }
  }

  const existingUser = userByEmail ?? userByPhone

  if (existingUser) {
    return {
      clientId: existingUser.id,
      createdTemporaryUser: false
    }
  }

  const createdUser = await prisma.user.create({
    data: {
      temporary: true,
      role: 'User',
      name: params.name,
      surname: params.surname,
      email: params.email,
      phone: params.phone,
      comment: params.comment
    },
    select: {
      id: true
    }
  })

  return {
    clientId: createdUser.id,
    createdTemporaryUser: true
  }
}

export async function createCheckoutBooking({
  dto,
  sessionUserId
}: CreateCheckoutBookingParams): Promise<CheckoutResponse> {
  const payload = normalizeCheckoutPayload(dto)
  const bookingPickupPointId = payload.rentalPointId ?? DEFAULT_RENTAL_POINT_ID
  const availabilityRentalPointId = payload.orderType === 'self-pickup'
    ? bookingPickupPointId
    : null

  if (!bookingPickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось определить пункт проката для оформления заявки.'
    })
  }

  const rentalPoint = await prisma.rentalPoint.findUnique({
    where: {
      id: bookingPickupPointId
    },
    select: {
      id: true,
      address: true
    }
  })

  if (!rentalPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт проката не найден.'
    })
  }

  const productIds = payload.items.map(item => item.uuid)
  const rentalDays = Math.max(
    1,
    Math.ceil((payload.parsedEndDate.getTime() - payload.parsedStartDate.getTime()) / (1000 * 60 * 60 * 24))
  )

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: productIds
      }
    },
    select: {
      id: true,
      name: true,
      SKU: true,
      dailyPrice: true,
      deposit: true,
      availableIn: {
        where: {
          isActive: true,
          ...(availabilityRentalPointId ? { rentalPointId: availabilityRentalPointId } : {})
        },
        select: {
          stockQuantity: true
        }
      }
    }
  })

  const productMap = new Map(products.map(product => [product.id, product]))
  const missingProductIds = productIds.filter(productId => !productMap.has(productId))

  if (missingProductIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некоторые товары из корзины больше недоступны. Обновите корзину перед оформлением.'
    })
  }

  const confirmedBookingsByProductId = await getConfirmedBookingsByProductIds({
    productIds,
    rentalPointId: availabilityRentalPointId,
    parsedStartDate: payload.parsedStartDate,
    parsedEndDate: payload.parsedEndDate
  })

  const unavailableProducts = payload.items.filter((item) => {
    const product = productMap.get(item.uuid)

    if (!product) {
      return true
    }

    const availableQuantity = product.availableIn.reduce((totalQuantity, point) => {
      return totalQuantity + point.stockQuantity
    }, 0)
    const confirmedBookingsCount = confirmedBookingsByProductId.get(item.uuid) ?? 0

    return availableQuantity < confirmedBookingsCount + item.amount
  })

  if (unavailableProducts.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Часть товаров уже недоступна на выбранные даты. Проверьте корзину перед оформлением.'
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

  const totalCost = payload.items.reduce((total, item) => {
    const product = productMap.get(item.uuid)
    return total + (product ? product.dailyPrice * rentalDays * item.amount : 0)
  }, 0)

  const totalDeposit = payload.items.reduce((total, item) => {
    const product = productMap.get(item.uuid)
    return total + (product ? product.deposit * rentalDays * item.amount : 0)
  }, 0)

  const booking = await prisma.booking.create({
    data: {
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      clientId,
      pickupPointId: bookingPickupPointId,
      status: 'Pending',
      type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
      deliveryAddress: payload.deliveryAddress,
      totalCost,
      deposit: totalDeposit,
      comment: payload.comment,
      customerName: buildCustomerName(payload.name, payload.surname),
      customerPhone: payload.phone,
      customerEmail: payload.email,
      items: {
        create: payload.items.map(item => ({
          productId: item.uuid,
          quantity: item.amount
        }))
      }
    },
    select: {
      id: true,
      clientId: true,
      status: true
    }
  })

  try {
    await sendTelegramBookingNotification({
      bookingId: booking.id,
      customerName: buildCustomerName(payload.name, payload.surname) || payload.name,
      email: payload.email,
      phone: payload.phone,
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      orderType: payload.orderType,
      deliveryAddress: payload.deliveryAddress,
      rentalPointAddress: rentalPoint.address,
      totalCost,
      totalDeposit,
      comment: payload.comment,
      items: payload.items.map((item) => {
        const product = productMap.get(item.uuid)

        return {
          name: product?.name ?? item.uuid,
          sku: product?.SKU ?? item.uuid,
          quantity: item.amount,
          dailyPrice: product?.dailyPrice ?? 0,
          deposit: product?.deposit ?? 0
        }
      })
    })
  } catch (error) {
    console.error('[telegram] Failed to send booking notification', error)
  }

  return {
    bookingId: booking.id,
    status: booking.status,
    clientId: booking.clientId,
    createdTemporaryUser
  }
}
