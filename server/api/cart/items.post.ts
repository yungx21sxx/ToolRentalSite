import type { CartFetchDto } from '#shared/types/client/dto/cart-fetch.dto'
import type { CartResponse } from '#shared/types/client/response/cart.response'

import { prisma } from '../../shared/prisma'
import { getConfirmedBookingsByProductIds } from '../../utils/booking-availability'

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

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

export default defineEventHandler(async (event): Promise<CartResponse> => {
  const dto = await readBody<CartFetchDto>(event)

  const aggregatedItems = new Map<string, number>()

  for (const item of dto.items ?? []) {
    const uuid = item.uuid?.trim()

    if (!uuid) {
      continue
    }

    aggregatedItems.set(
      uuid,
      (aggregatedItems.get(uuid) ?? 0) + normalizePositiveInteger(item.amount, 1)
    )
  }

  const normalizedItems = Array.from(aggregatedItems.entries()).map(([uuid, amount]) => ({
    uuid,
    amount
  }))

  if (normalizedItems.length === 0) {
    return {
      items: [],
      summary: {
        totalAmount: 0,
        totalPrice: 0,
        totalDeposit: 0,
        rentalDays: 1
      },
      missingProductIds: []
    }
  }

  const productIds = normalizedItems.map(item => item.uuid)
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
      deposit: true,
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

  const items = normalizedItems.flatMap((item) => {
    const product = productMap.get(item.uuid)

    if (!product) {
      return []
    }

    const availableQuantity = product.availableIn.reduce((totalQuantity, rentalPoint) => {
      return totalQuantity + rentalPoint.stockQuantity
    }, 0)
    const confirmedBookingsCount = confirmedBookingsByProductId.get(product.id) ?? 0
    const requiredQuantity = shouldCheckAvailability
      ? confirmedBookingsCount + item.amount
      : item.amount

    return [{
      id: product.id,
      name: product.name,
      SKU: product.SKU,
      photo: product.photo,
      dailyPrice: product.dailyPrice,
      deposit: product.deposit,
      amount: item.amount,
      rentalDays,
      totalPrice: product.dailyPrice * rentalDays * item.amount,
      totalDeposit: product.deposit * item.amount,
      availableQuantity,
      isAvailable: availableQuantity >= requiredQuantity
    }]
  })

  return {
    items,
    summary: {
      totalAmount: items.reduce((total, item) => total + item.amount, 0),
      totalPrice: items.reduce((total, item) => total + item.totalPrice, 0),
      totalDeposit: items.reduce((total, item) => total + item.totalDeposit, 0),
      rentalDays
    },
    missingProductIds
  }
})
