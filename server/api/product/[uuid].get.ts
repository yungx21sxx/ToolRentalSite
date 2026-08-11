import type { ProductResponse } from '#shared/types/client/response/product.response'

import { prisma } from '../../shared/prisma'
import { getConfirmedBookingsByProductIds } from '../../utils/booking-availability'

function normalizePositiveInteger(value: unknown, fallback: number) {
  const normalizedValue = Array.isArray(value) ? value[0] : value
  const parsedValue = Number(normalizedValue)

  if (!Number.isFinite(parsedValue)) {
    return fallback
  }

  return Math.max(1, Math.floor(parsedValue))
}

function normalizeNullableString(value: unknown) {
  const normalizedValue = Array.isArray(value) ? value[0] : value

  if (typeof normalizedValue !== 'string') {
    return null
  }

  return normalizedValue.trim() || null
}

function parseDate(value: string | null | undefined) {
  if (!value) {
    return null
  }

  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    return null
  }

  return parsedDate
}

function getRentalDays(startDate: string | null | undefined, endDate: string | null | undefined) {
  const parsedStartDate = parseDate(startDate)
  const parsedEndDate = parseDate(endDate)

  if (!parsedStartDate || !parsedEndDate) {
    return 1
  }

  const diffInMs = parsedEndDate.getTime() - parsedStartDate.getTime()
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  return Math.max(1, diffInDays)
}

function hasValidDateRange(startDate: string | null | undefined, endDate: string | null | undefined) {
  return Boolean(parseDate(startDate) && parseDate(endDate))
}

export default defineEventHandler(async (event): Promise<ProductResponse> => {
  const uuid = getRouterParam(event, 'uuid')?.trim()

  if (!uuid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const query = getQuery(event)
  const amount = normalizePositiveInteger(query.amount, 1)
  const startDate = normalizeNullableString(query.startDate)
  const endDate = normalizeNullableString(query.endDate)
  const rentalPointId = normalizeNullableString(query.rentalPointId)
  const rentalDays = getRentalDays(startDate, endDate)
  const shouldCheckAvailability = hasValidDateRange(startDate, endDate)
  const parsedStartDate = parseDate(startDate)
  const parsedEndDate = parseDate(endDate)

  const product = await prisma.product.findUnique({
    where: {
      id: uuid
    },
    select: {
      id: true,
      name: true,
      SKU: true,
      photo: true,
      photos: {
        select: {
          id: true,
          urlMin: true,
          urlFull: true,
          rotation: true,
          position: true
        },
        orderBy: [
          {
            position: 'asc'
          },
          {
            id: 'asc'
          }
        ]
      },
      dailyPrice: true,
      deposit: true,
      descriptionHTML: true,
      availableIn: {
        where: {
          isActive: true,
          ...(rentalPointId ? { rentalPointId } : {})
        },
        orderBy: {
          rentalPoint: {
            address: 'asc'
          }
        },
        select: {
          rentalPointId: true,
          stockQuantity: true,
          rentalPoint: {
            select: {
              address: true
            }
          }
        }
      },
      subCategory: {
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
        }
      }
    }
  })

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден'
    })
  }

  let confirmedBookingsCount = 0

  if (shouldCheckAvailability && parsedStartDate && parsedEndDate) {
    const confirmedBookingsByProductId = await getConfirmedBookingsByProductIds({
      productIds: [uuid],
      rentalPointId,
      parsedStartDate,
      parsedEndDate
    })

    confirmedBookingsCount = confirmedBookingsByProductId.get(uuid) ?? 0
  }

  const availableQuantity = product.availableIn.reduce((totalQuantity, rentalPoint) => {
    return totalQuantity + rentalPoint.stockQuantity
  }, 0)

  const isAvailable = shouldCheckAvailability
    ? availableQuantity >= confirmedBookingsCount + amount
    : availableQuantity >= amount

  return {
    id: product.id,
    name: product.name,
    SKU: product.SKU,
    photo: product.photo,
    photos: product.photos,
    dailyPrice: product.dailyPrice,
    deposit: product.deposit,
    descriptionHTML: product.descriptionHTML,
    amount,
    rentalDays,
    totalPrice: product.dailyPrice * rentalDays * amount,
    availableQuantity,
    rentalPoints: product.availableIn.map(item => ({
      rentalPointId: item.rentalPointId,
      address: item.rentalPoint.address,
      stockQuantity: item.stockQuantity
    })),
    isAvailable,
    subCategory: product.subCategory
  }
})
