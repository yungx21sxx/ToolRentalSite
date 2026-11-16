import type { ProductResponse } from '#shared/types/client/response/product.response'

import { prisma } from '../../shared/prisma'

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

function getRentalDays(startDate: string | null | undefined, endDate: string | null | undefined) {
  const parsedStartDate = startDate ? new Date(startDate) : null
  const parsedEndDate = endDate ? new Date(endDate) : null

  if (!parsedStartDate || !parsedEndDate || Number.isNaN(parsedStartDate.getTime()) || Number.isNaN(parsedEndDate.getTime())) {
    return 1
  }

  const diffInMs = parsedEndDate.getTime() - parsedStartDate.getTime()
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  return Math.max(1, diffInDays)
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
  const rentalDays = getRentalDays(startDate, endDate)

  const product = await prisma.product.findFirst({
    where: {
      id: uuid
    },
    select: {
      id: true,
      name: true,
      SKU: true,
      forRent: true,
      forSale: true,
      salePrice: true,
      saleStock: true,
      slug: true,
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
        orderBy: {
          rentalPoint: {
            label: 'asc'
          }
        },
        select: {
          rentalPointId: true,
          stockQuantity: true,
          isActive: true,
          saleStock: true,
          saleActive: true,
          rentalPoint: {
            select: {
              label: true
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

  const rentalAvailability = product.availableIn.filter(item => item.isActive)
  const availableQuantity = rentalAvailability.reduce((totalQuantity, rentalPoint) => {
    return totalQuantity + rentalPoint.stockQuantity
  }, 0)

  const isAvailable = availableQuantity > 0
  const totalDeposit = product.deposit * amount

  return {
    id: product.id,
    name: product.name,
    SKU: product.SKU ?? '',
    photo: product.photo,
    photos: product.photos,
    dailyPrice: product.dailyPrice,
    deposit: totalDeposit,
    descriptionHTML: product.descriptionHTML,
    amount,
    rentalDays,
    totalPrice: product.dailyPrice * rentalDays * amount,
    availableQuantity,
    rentalPoints: rentalAvailability.map(item => ({
      rentalPointId: item.rentalPointId,
      label: item.rentalPoint.label,
      stockQuantity: item.stockQuantity
    })),
    salePoints: product.availableIn
      .filter(item => item.saleActive)
      .map(item => ({
        rentalPointId: item.rentalPointId,
        label: item.rentalPoint.label,
        stockQuantity: item.saleStock
      })),
    isAvailable,
    forRent: product.forRent,
    forSale: product.forSale,
    salePrice: product.salePrice,
    saleStock: product.saleStock,
    slug: product.slug,
    subCategory: product.subCategory
  }
})
