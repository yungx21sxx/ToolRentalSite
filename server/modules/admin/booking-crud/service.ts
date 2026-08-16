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

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function formatDateForInput(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null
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

async function validateBookingTarget(payload: NormalizedAdminBookingPayload, bookingId?: string) {
  const [rentalPoint, existingBooking] = await Promise.all([
    prisma.rentalPoint.findUnique({
      where: {
        id: payload.pickupPointId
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
      pickupPointId: true,
      status: true,
      totalCost: true,
      deposit: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      comment: true,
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
      pickupPointId: booking.pickupPointId,
      status: booking.status as SharedBookingStatus,
      clientId: booking.client?.id ?? null,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerEmail: booking.customerEmail,
      comment: booking.comment,
      totalCost: booking.totalCost,
      deposit: booking.deposit,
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
        productSKU: item.product.SKU,
        quantity: item.quantity,
        dailyPrice: item.product.dailyPrice,
        deposit: item.product.deposit
      }))
    },
    ...options
  }
}

export async function createAdminBooking(
  payload: NormalizedAdminBookingPayload
): Promise<AdminBookingUpsertResponse> {
  await validateBookingTarget(payload)

  const [clientData] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload)
  ])

  const booking = await prisma.booking.create({
    data: {
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      closeDate: payload.parsedCloseDate,
      pickupPointId: payload.pickupPointId,
      status: payload.status as PrismaBookingStatus,
      clientId: clientData.clientId,
      customerName: clientData.customerName,
      customerPhone: clientData.customerPhone,
      customerEmail: clientData.customerEmail,
      comment: payload.comment,
      totalCost: payload.totalCost,
      deposit: payload.deposit,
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
  payload: NormalizedAdminEditBookingPayload
): Promise<AdminBookingUpsertResponse> {
  await validateBookingTarget(payload, payload.id)

  const [clientData] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload)
  ])

  const booking = await prisma.booking.update({
    where: {
      id: payload.id
    },
    data: {
      startDate: payload.parsedStartDate,
      endDate: payload.parsedEndDate,
      closeDate: payload.parsedCloseDate,
      pickupPointId: payload.pickupPointId,
      status: payload.status as PrismaBookingStatus,
      clientId: clientData.clientId,
      customerName: clientData.customerName,
      customerPhone: clientData.customerPhone,
      customerEmail: clientData.customerEmail,
      comment: payload.comment,
      totalCost: payload.totalCost,
      deposit: payload.deposit,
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
