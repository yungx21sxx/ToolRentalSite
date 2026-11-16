import type { FavoritesFetchDto } from '#shared/types/client/dto/favorites-fetch.dto'
import type { FavoritesResponse } from '#shared/types/client/response/favorites.response'

import { prisma } from '../../shared/prisma'
import { getConfirmedBookingsByProductIds } from '../../utils/booking-availability'

function normalizeNullableString(value: string | null | undefined) {
  return value?.trim() || null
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

export default defineEventHandler(async (event): Promise<FavoritesResponse> => {
  const dto = await readBody<FavoritesFetchDto>(event)
  const productIds = Array.from(new Set(
    (dto.uuids ?? [])
      .map(uuid => uuid.trim())
      .filter(Boolean)
  ))

  if (productIds.length === 0) {
    return {
      items: [],
      missingProductIds: []
    }
  }

  const rentalPointId = normalizeNullableString(dto.rentalPointId)
  const startDate = normalizeNullableString(dto.startDate)
  const endDate = normalizeNullableString(dto.endDate)
  const rentalDays = getRentalDays(startDate, endDate)
  const parsedStartDate = parseDate(startDate)
  const parsedEndDate = parseDate(endDate)
  const shouldCheckAvailability = hasValidDateRange(startDate, endDate)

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

  const productMap = new Map(products.map(product => [product.id, product]))
  const missingProductIds = productIds.filter(productId => !productMap.has(productId))

  let confirmedBookingsByProductId = new Map<string, number>()

  if (shouldCheckAvailability && parsedStartDate && parsedEndDate) {
    confirmedBookingsByProductId = await getConfirmedBookingsByProductIds({
      productIds,
      rentalPointId,
      parsedStartDate,
      parsedEndDate
    })
  }

  return {
    items: productIds.flatMap((productId) => {
      const product = productMap.get(productId)

      if (!product) {
        return []
      }

      const availableQuantity = product.availableIn.reduce((totalQuantity, rentalPoint) => {
        return totalQuantity + rentalPoint.stockQuantity
      }, 0)
      const confirmedBookingsCount = confirmedBookingsByProductId.get(product.id) ?? 0
      const requiredQuantity = shouldCheckAvailability
        ? confirmedBookingsCount + 1
        : 1

      return [{
        id: product.id,
        name: product.name,
        slug: null,
        SKU: product.SKU ?? '',
        photo: product.photo,
        dailyPrice: product.dailyPrice,
        totalPrice: product.dailyPrice * rentalDays,
        amount: 1,
        rentalDays,
        isAvailable: availableQuantity >= requiredQuantity
      }]
    }),
    missingProductIds
  }
})
