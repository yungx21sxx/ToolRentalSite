import type { ProductSearchDto } from '#shared/types/admin/dto/product-search.dto'
import type {
  AdminProductSearchItemResponse,
  AdminProductSearchResponse
} from '#shared/types/admin/response/product-search.response'
import type { Prisma } from '../../../../prisma/generated/client'

import Fuse from 'fuse.js'
import { prisma } from '#server/shared/prisma'

const MAX_RESULTS = 20

function normalizeSearchDto(dto: ProductSearchDto) {
  const query = dto?.query?.trim()
  const searchType = dto?.searchType

  if (searchType !== 'SKU' && searchType !== 'name') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный тип поиска товара.'
    })
  }

  if (!query) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Поисковый запрос не должен быть пустым.'
    })
  }

  return {
    searchType,
    query,
    rentalPointId: dto?.rentalPointId?.trim() || null,
    forSale: dto?.forSale === true
  }
}

function normalizeText(value: string | null | undefined) {
  return value?.trim().toLocaleLowerCase('ru-RU') ?? ''
}

function orderProductsByMatchedIds<T extends { id: string }>(products: T[], matchedIds: string[]) {
  const orderMap = new Map(matchedIds.map((id, index) => [id, index]))

  return [...products].sort((left, right) => {
    return (orderMap.get(left.id) ?? Number.MAX_SAFE_INTEGER)
      - (orderMap.get(right.id) ?? Number.MAX_SAFE_INTEGER)
  })
}

function mapProductItem(product: {
  id: string
  name: string
  SKU: string | null
  dailyPrice: number
  deposit: number
  salePrice: number
  saleStock: number
  photo: string | null
  subCategory: {
    name: string
  }
  availableIn: Array<{
    rentalPointId: string
    saleStock: number
    stockQuantity: number
    rentalPoint: {
      label: string
    }
  }>
}, forSale: boolean, rentalPointId: string | null): AdminProductSearchItemResponse {
  const salePoints = forSale
    ? product.availableIn.map(item => ({
        rentalPointId: item.rentalPointId,
        label: item.rentalPoint.label,
        saleStock: item.saleStock
      }))
    : []
  const selectedPoint = rentalPointId
    ? salePoints.find(point => point.rentalPointId === rentalPointId)
    : undefined
  const rentPointName = product.availableIn.length
    ? product.availableIn.map(item => item.rentalPoint.label).join(', ')
    : 'Пункт не указан'

  return {
    uuid: product.id,
    name: product.name,
    SKU: product.SKU ?? '',
    dailyPrice: product.dailyPrice,
    deposit: product.deposit,
    salePrice: product.salePrice,
    saleStock: forSale ? (selectedPoint?.saleStock ?? 0) : product.saleStock,
    salePoints,
    rentPointName,
    subcategoryName: product.subCategory.name,
    photoURL: product.photo,
    availableQuantity: product.availableIn.reduce((total, point) => total + point.stockQuantity, 0)
  }
}

export default defineEventHandler(async (event): Promise<AdminProductSearchResponse> => {
  const dto = normalizeSearchDto(await readBody<ProductSearchDto>(event))
  const where: Prisma.ProductWhereInput = {
    ...(dto.forSale ? { forSale: true } : {}),
    ...(dto.rentalPointId && !dto.forSale
      ? {
          availableIn: {
            some: {
              rentalPointId: dto.rentalPointId,
              isActive: true
            }
          }
        }
      : {})
  }

  const searchableProducts = await prisma.product.findMany({
    where,
    orderBy: [
      {
        name: 'asc'
      },
      {
        createdAt: 'desc'
      }
    ],
    select: {
      id: true,
      name: true,
      SKU: true
    }
  })

  const matchedIds = (dto.searchType === 'SKU'
    ? searchableProducts
        .filter(product => normalizeText(product.SKU).startsWith(normalizeText(dto.query)))
        .map(product => product.id)
    : new Fuse(searchableProducts, {
        keys: ['name'],
        includeScore: true,
        threshold: 0.4,
        ignoreLocation: true,
        minMatchCharLength: 2
      })
        .search(dto.query)
        .map(({ item }) => item.id))
    .slice(0, MAX_RESULTS)

  if (matchedIds.length === 0) {
    return {
      items: []
    }
  }

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: matchedIds
      }
    },
    select: {
      id: true,
      name: true,
      SKU: true,
      dailyPrice: true,
      deposit: true,
      salePrice: true,
      saleStock: true,
      photo: true,
      subCategory: {
        select: {
          name: true
        }
      },
      availableIn: {
        ...(dto.forSale
          ? {
              where: {
                saleActive: true
              }
            }
          : dto.rentalPointId
            ? {
                where: {
                  rentalPointId: dto.rentalPointId,
                  isActive: true
                }
              }
            : {
                where: {
                  isActive: true
                }
              }),
        orderBy: {
          rentalPoint: {
            label: 'asc'
          }
        },
        select: {
          rentalPointId: true,
          saleStock: true,
          stockQuantity: true,
          rentalPoint: {
            select: {
              label: true
            }
          }
        }
      }
    }
  })

  return {
    items: orderProductsByMatchedIds(products, matchedIds)
      .map(product => mapProductItem(product, dto.forSale, dto.rentalPointId))
  }
})
