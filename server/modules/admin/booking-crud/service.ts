import type {
  NormalizedAdminBookingPayload,
  NormalizedAdminEditBookingPayload
} from '#server/modules/admin/booking-crud/types'
import type { BookingStatus as SharedBookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFormResponse,
  AdminBookingSubCategoryOption,
  AdminBookingUpsertResponse
} from '#shared/types/admin/booking-crud'
import type { BookingStatus as PrismaBookingStatus } from '../../../../prisma/generated/client'
import { prisma } from '#server/shared/prisma'

import { DEFAULT_RENTAL_POINT_ID } from '#shared/config/rental-points'
import { BookingStatus } from '#shared/enums/bookings'

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function formatDateForInput(value: Date | null) {
  return value ? value.toISOString() : null
}

async function loadFormOptions() {
  const [subCategories, rentalPoints] = await Promise.all([
    prisma.subCategory.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: [
        {
          category: {
            name: 'asc'
          }
        },
        {
          name: 'asc'
        }
      ]
    }),
    prisma.rentalPoint.findMany({
      select: {
        id: true,
        address: true
      },
      orderBy: {
        address: 'asc'
      }
    })
  ])

  return {
    subCategories: subCategories.map<AdminBookingSubCategoryOption>(subCategory => ({
      value: subCategory.id,
      label: `${subCategory.category.name} / ${subCategory.name}`,
      name: subCategory.name,
      slug: subCategory.slug,
      categoryId: subCategory.category.id,
      categoryName: subCategory.category.name,
      categorySlug: subCategory.category.slug
    })),
    rentalPoints: rentalPoints.map(rentalPoint => ({
      value: rentalPoint.id,
      label: rentalPoint.address,
      address: rentalPoint.address
    }))
  }
}

async function resolveBookingClientData(payload: NormalizedAdminBookingPayload) {
  if (!payload.clientId) {
    return {
      clientId: null,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail
    }
  }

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

  return {
    clientId: client.id,
    customerName: payload.customerName ?? buildFullName(client.name, client.surname, client.patronymic),
    customerPhone: payload.customerPhone ?? client.phone,
    customerEmail: payload.customerEmail ?? client.email
  }
}

async function resolveProductsForBooking(payload: NormalizedAdminBookingPayload) {
  const productIds = payload.items.map(item => item.productId)
  const products = await prisma.product.findMany({
    where: {
      id: {
        in: productIds
      }
    },
    select: {
      id: true,
      name: true,
      dailyPrice: true,
      deposit: true,
      availableIn: {
        where: {
          isActive: true
        },
        select: {
          stockQuantity: true
        }
      }
    }
  })

  const productMap = new Map(products.map(product => [product.id, product]))

  if (productMap.size !== productIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Один или несколько выбранных товаров не найдены.'
    })
  }

  payload.items.forEach((item) => {
    const product = productMap.get(item.productId)

    if (!product || !product.availableIn.length) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некоторые товары сейчас недоступны.'
      })
    }

    const totalAvailableQuantity = product.availableIn.reduce((total, point) => {
      return total + point.stockQuantity
    }, 0)

    if (item.quantity > totalAvailableQuantity) {
      throw createError({
        statusCode: 400,
        statusMessage: `Недостаточно остатка для товара "${product.name}".`
      })
    }
  })

  return productMap
}

async function validateBookingTarget(
  pickupPointId: string,
  bookingId?: string
) {
  const [rentalPoint, existingBooking] = await Promise.all([
    prisma.rentalPoint.findUnique({
      where: {
        id: pickupPointId
      },
      select: {
        id: true
      }
    }),
    bookingId
      ? prisma.booking.findUnique({
          where: {
            id: bookingId
          },
          select: {
            id: true
          }
        })
      : Promise.resolve(null)
  ])

  if (!rentalPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт выдачи не найден.'
    })
  }

  if (bookingId && !existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }
}

function buildBookingItems(payload: NormalizedAdminBookingPayload) {
  return payload.items.map(item => ({
    productId: item.productId,
    quantity: item.quantity
  }))
}

async function resolveExtraServiceIds(
  services: Array<{ name: string, price: number }>
) {
  const ids: string[] = []
  const seenNames = new Set<string>()

  for (const service of services) {
    const name = service.name.trim()

    if (!name || seenNames.has(name)) {
      continue
    }

    seenNames.add(name)

    const saved = await prisma.extraService.upsert({
      where: {
        name
      },
      update: {
        price: service.price
      },
      create: {
        name,
        price: service.price
      },
      select: {
        id: true
      }
    })

    ids.push(saved.id)
  }

  return ids.map(id => ({ id }))
}

async function resolveAdministratedByIdForCreate(
  payload: NormalizedAdminBookingPayload,
  sessionUserId: string | null
) {
  if (payload.status !== BookingStatus.InProgress) {
    return null
  }

  if (!sessionUserId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Не удалось определить администратора для активной брони.'
    })
  }

  return sessionUserId
}

async function resolveAdministratedByIdForUpdate(
  payload: NormalizedAdminEditBookingPayload,
  sessionUserId: string | null
) {
  if (payload.status === BookingStatus.InProgress) {
    if (!sessionUserId) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Не удалось определить администратора для активной брони.'
      })
    }

    return sessionUserId
  }

  if (payload.status === BookingStatus.Cancelled) {
    return null
  }

  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: payload.id
    },
    select: {
      administratedById: true
    }
  })

  if (!existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }

  return existingBooking.administratedById
}

export async function getAdminBookingFormData(bookingId?: string): Promise<AdminBookingFormResponse> {
  const options = await loadFormOptions()

  if (!bookingId) {
    return {
      booking: null,
      ...options
    }
  }

  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      closeDate: true,
      type: true,
      deliveryAddress: true,
      pickupPointId: true,
      status: true,
      saleAmount: true,
      totalCost: true,
      saleTotalCost: true,
      deposit: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      comment: true,
      extraServices: {
        select: {
          name: true,
          price: true
        },
        orderBy: {
          name: 'asc'
        }
      },
      client: {
        select: {
          id: true,
          name: true,
          surname: true,
          patronymic: true
        }
      },
      items: {
        select: {
          productId: true,
          quantity: true,
          product: {
            select: {
              name: true,
              SKU: true,
              dailyPrice: true,
              deposit: true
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

  if (!booking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }

  return {
    booking: {
      id: booking.id,
      startDate: formatDateForInput(booking.startDate) ?? '',
      endDate: formatDateForInput(booking.endDate) ?? '',
      closeDate: formatDateForInput(booking.closeDate),
      orderType: booking.type === 'Delivery' ? 'delivery' : 'self-pickup',
      pickupPointId: booking.pickupPointId,
      deliveryAddress: booking.deliveryAddress ?? null,
      status: booking.status as SharedBookingStatus,
      clientId: booking.client?.id ?? null,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerEmail: booking.customerEmail,
      comment: booking.comment,
      saleAmount: booking.saleAmount,
      totalCost: booking.totalCost,
      saleTotalCost: booking.saleTotalCost,
      deposit: booking.deposit,
      extraServices: booking.extraServices.map(service => ({
        name: service.name,
        price: service.price
      })),
      user: booking.client
        ? {
            id: booking.client.id,
            fullName: buildFullName(
              booking.client.name,
              booking.client.surname,
              booking.client.patronymic
            )
          }
        : null,
      items: booking.items.map(item => ({
        productId: item.productId,
        productName: item.product.name,
        productSKU: item.product.SKU ?? '',
        quantity: item.quantity,
        dailyPrice: item.product.dailyPrice,
        deposit: item.product.deposit
      }))
    },
    ...options
  }
}

export async function createAdminBooking(
  payload: NormalizedAdminBookingPayload,
  sessionUserId: string | null
): Promise<AdminBookingUpsertResponse> {
  const bookingPickupPointId = payload.pickupPointId ?? DEFAULT_RENTAL_POINT_ID

  if (!bookingPickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось определить пункт выдачи для брони.'
    })
  }

  await validateBookingTarget(bookingPickupPointId)

  const extraServices = await resolveExtraServiceIds(payload.extraServices)
  const [clientData, , administratedById] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload),
    resolveAdministratedByIdForCreate(payload, sessionUserId)
  ])

  const booking = await prisma.booking.create({
    data: {
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      closeDate: payload.parsedCloseDate,
      pickupPointId: bookingPickupPointId,
      status: payload.status as PrismaBookingStatus,
      type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
      deliveryAddress: payload.deliveryAddress,
      administratedById,
      clientId: clientData.clientId,
      customerName: clientData.customerName,
      customerPhone: clientData.customerPhone,
      customerEmail: clientData.customerEmail,
      comment: payload.comment,
      saleAmount: payload.saleAmount,
      totalCost: payload.totalCost,
      saleTotalCost: payload.saleTotalCost,
      deposit: payload.deposit,
      extraServices: {
        connect: extraServices
      },
      items: {
        create: buildBookingItems(payload)
      }
    },
    select: {
      id: true
    }
  })

  return {
    id: booking.id
  }
}

export async function updateAdminBooking(
  payload: NormalizedAdminEditBookingPayload,
  sessionUserId: string | null
): Promise<AdminBookingUpsertResponse> {
  const bookingPickupPointId = payload.pickupPointId ?? DEFAULT_RENTAL_POINT_ID

  if (!bookingPickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось определить пункт выдачи для брони.'
    })
  }

  await validateBookingTarget(bookingPickupPointId, payload.id)

  const extraServices = await resolveExtraServiceIds(payload.extraServices)
  const [clientData, , administratedById] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload),
    resolveAdministratedByIdForUpdate(payload, sessionUserId)
  ])

  const booking = await prisma.booking.update({
    where: {
      id: payload.id
    },
    data: {
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      closeDate: payload.parsedCloseDate,
      pickupPointId: bookingPickupPointId,
      status: payload.status as PrismaBookingStatus,
      type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
      deliveryAddress: payload.deliveryAddress,
      administratedById,
      clientId: clientData.clientId,
      customerName: clientData.customerName,
      customerPhone: clientData.customerPhone,
      customerEmail: clientData.customerEmail,
      comment: payload.comment,
      saleAmount: payload.saleAmount,
      totalCost: payload.totalCost,
      saleTotalCost: payload.saleTotalCost,
      deposit: payload.deposit,
      extraServices: {
        set: extraServices
      },
      items: {
        deleteMany: {},
        create: buildBookingItems(payload)
      }
    },
    select: {
      id: true
    }
  })

  return {
    id: booking.id
  }
}
