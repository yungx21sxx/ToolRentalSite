import type { SimilarProductsResponse } from '#shared/types/client/response/catalog.response'

import { prisma } from '../../shared/prisma'
import { getConfirmedBookingsByProductIds } from '../../utils/booking-availability'

const SIMILAR_PRODUCTS_LIMIT = 15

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

export default defineEventHandler(async (event): Promise<SimilarProductsResponse> => {
  const query = getQuery(event)
  const productId = normalizeNullableString(query.productId)
  const startDate = normalizeNullableString(query.startDate)
  const endDate = normalizeNullableString(query.endDate)
  const rentalPointId = normalizeNullableString(query.rentalPointId)
  const rentalDays = getRentalDays(startDate, endDate)
  const shouldCheckAvailability = hasValidDateRange(startDate, endDate)
  const parsedStartDate = parseDate(startDate)
  const parsedEndDate = parseDate(endDate)

  if (!productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const currentProduct = await prisma.product.findUnique({
    where: {
      id: productId
    },
    select: {
      id: true,
      subCategoryId: true
    }
  })

  if (!currentProduct) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден'
    })
  }

  const where = {
    id: {
      not: currentProduct.id
    },
    subCategoryId: currentProduct.subCategoryId,
    forRent: true
  } as const

  const [totalCount, products] = await prisma.$transaction([
    prisma.product.count({
      where
    }),
    prisma.product.findMany({
      where,
      orderBy: [
        {
          createdAt: 'desc'
        },
        {
          name: 'asc'
        }
      ],
      take: SIMILAR_PRODUCTS_LIMIT,
      select: {
        id: true,
        name: true,
        SKU: true,
        photo: true,
        dailyPrice: true,
        availableIn: {
          where: {
            isActive: true,
            ...(rentalPointId ? { rentalPointId } : {})
          },
          select: {
            stockQuantity: true
          }
        }
      }
    })
  ])

  const confirmedBookingsByProductId = new Map<string, number>()

  if (shouldCheckAvailability && parsedStartDate && parsedEndDate && products.length > 0) {
    const bookingCounts = await getConfirmedBookingsByProductIds({
      productIds: products.map(product => product.id),
      rentalPointId,
      parsedStartDate,
      parsedEndDate
    })

    for (const [id, count] of bookingCounts.entries()) {
      confirmedBookingsByProductId.set(id, count)
    }
  }

  return {
    totalCount,
    items: products.map((product) => {
      const availableQuantity = product.availableIn.reduce((totalQuantity, rentalPoint) => {
        return totalQuantity + rentalPoint.stockQuantity
      }, 0)
      const confirmedBookingsCount = confirmedBookingsByProductId.get(product.id) ?? 0
      const isAvailable = availableQuantity >= confirmedBookingsCount + 1

      return {
        id: product.id,
        name: product.name,
        slug: null,
        SKU: product.SKU ?? '',
        photo: product.photo,
        dailyPrice: product.dailyPrice,
        totalPrice: product.dailyPrice * rentalDays,
        rentalDays,
        isAvailable
      }
    })
  }
})
