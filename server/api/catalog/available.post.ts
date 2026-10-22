import type { CatalogFetchDto } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogResponse } from '#shared/types/client/response/catalog.response'
import type { Prisma } from '../../../prisma/generated/client'

import { prisma } from '../../shared/prisma'
import { getCatalogAvailabilityWhere, getCatalogInventoryWhere } from '../../utils/catalog-availability'

const PAGE_SIZE = 24

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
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
function getOrderBy(sortBy: CatalogFetchDto['sortBy']): Prisma.ProductOrderByWithRelationInput[] {
  switch (sortBy) {
    case 'price-asc':
      return [{ dailyPrice: 'asc' }, { name: 'asc' }]
    case 'price-desc':
      return [{ dailyPrice: 'desc' }, { name: 'asc' }]
    case 'alphabet-asc':
      return [{ name: 'asc' }]
    case 'alphabet-desc':
      return [{ name: 'desc' }]
    case 'default':
    default:
      return [
        { bookingItems: { _count: 'desc' } },
        { createdAt: 'desc' },
        { name: 'asc' }
      ]
  }
}

export default defineEventHandler(async (event): Promise<CatalogResponse> => {
  const dto = await readBody<CatalogFetchDto>(event)

  const category = dto.category?.trim() || null
  const subcategory = dto.subcategory?.trim() || null
  const orderType = dto.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const rentalPointId = orderType === 'self-pickup'
    ? dto.rentalPointId?.trim() || null
    : null
  const page = normalizePositiveInteger(dto.page, 1)
  const sortBy = dto.sortBy ?? 'default'
  const rentalDays = getRentalDays(dto.startDate, dto.endDate)

  const where: Prisma.ProductWhereInput = {
    ...getCatalogAvailabilityWhere({ orderType, rentalPointId }),
    subCategory: {
      ...(subcategory ? { slug: subcategory } : {}),
      ...(category ? { category: { slug: category } } : {})
    }
  }

  const [total, products] = await prisma.$transaction([
    prisma.product.count({
      where
    }),
    prisma.product.findMany({
      where,
      orderBy: getOrderBy(sortBy),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        SKU: true,
        photo: true,
        dailyPrice: true,
        availableIn: {
          where: getCatalogInventoryWhere({ orderType, rentalPointId }),
          select: {
            stockQuantity: true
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
  ])

  return {
    items: products.map((product) => {
      const availableQuantity = product.availableIn.reduce((totalQuantity, rentalPoint) => {
        return totalQuantity + rentalPoint.stockQuantity
      }, 0)
      const isAvailable = availableQuantity >= 1

      return {
        id: product.id,
        name: product.name,
        SKU: product.SKU ?? '',
        photo: product.photo,
        dailyPrice: product.dailyPrice,
        totalPrice: product.dailyPrice * rentalDays,
        rentalDays,
        isAvailable
      }
    }),
    page,
    pageSize: PAGE_SIZE,
    total,
    hasMore: page * PAGE_SIZE < total
  }
})
