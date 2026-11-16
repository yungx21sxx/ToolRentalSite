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
function getOrderBy(sortBy: CatalogFetchDto['sortBy'], mode: 'rent' | 'sale'): Prisma.ProductOrderByWithRelationInput[] {
  const priceField = mode === 'sale' ? 'salePrice' : 'dailyPrice'

  switch (sortBy) {
    case 'price-asc':
      return [{ [priceField]: 'asc' }, { name: 'asc' }]
    case 'price-desc':
      return [{ [priceField]: 'desc' }, { name: 'asc' }]
    case 'alphabet-asc':
      return [{ name: 'asc' }]
    case 'alphabet-desc':
      return [{ name: 'desc' }]
    case 'default':
    default:
      return mode === 'sale'
        ? [{ createdAt: 'desc' }, { name: 'asc' }]
        : [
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
  const mode = dto.mode === 'sale' ? 'sale' : 'rent'
  const orderType = dto.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const rentalPointId = mode === 'sale' || orderType !== 'self-pickup'
    ? null
    : dto.rentalPointId?.trim() || null
  const page = normalizePositiveInteger(dto.page, 1)
  const sortBy = dto.sortBy ?? 'default'
  const rentalDays = mode === 'sale' ? 1 : getRentalDays(dto.startDate, dto.endDate)

  const where: Prisma.ProductWhereInput = {
    ...(mode === 'sale'
      ? { forSale: true, saleStock: { gt: 0 } }
      : { forRent: true, ...getCatalogAvailabilityWhere({ orderType, rentalPointId }) }),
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
      orderBy: getOrderBy(sortBy, mode),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        slug: true,
        SKU: true,
        photo: true,
        dailyPrice: true,
        salePrice: true,
        saleStock: true,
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
      const price = mode === 'sale' ? product.salePrice : product.dailyPrice
      const isAvailable = mode === 'sale' ? product.saleStock > 0 : availableQuantity >= 1

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        SKU: product.SKU ?? '',
        photo: product.photo,
        dailyPrice: price,
        totalPrice: price * rentalDays,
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
