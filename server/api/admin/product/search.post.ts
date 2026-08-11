import type { ProductSearchDto, SearchType } from '#shared/types/admin/dto/product-search.dto'
import type {
  AdminProductSearchItemResponse,
  AdminProductSearchResponse
} from '#shared/types/admin/response/product-search.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'

const MAX_RESULTS = 20

function normalizeSearchDto(dto: ProductSearchDto) {
  const categoryUUID = dto?.categoryUUID?.trim()
  const subcategoryUUID = dto?.subcategoryUUID?.trim()
  const query = dto?.query?.trim()
  const searchType = dto?.searchType

  if (!categoryUUID) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указана категория для поиска товара.'
    })
  }

  if (!subcategoryUUID) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указана подкатегория для поиска товара.'
    })
  }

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
    categoryUUID,
    subcategoryUUID,
    searchType,
    query
  }
}

function buildSearchWhere(searchType: SearchType, query: string): Prisma.ProductWhereInput {
  if (searchType === 'SKU') {
    return {
      SKU: {
        contains: query
      }
    }
  }

  return {
    name: {
      contains: query
    }
  }
}

function mapProductItem(product: {
  id: string
  name: string
  SKU: string
  dailyPrice: number
  deposit: number
  photo: string | null
  subCategory: {
    name: string
  }
  availableIn: Array<{
    rentalPoint: {
      address: string
    }
  }>
}): AdminProductSearchItemResponse {
  const rentPointName = product.availableIn.length
    ? product.availableIn.map(item => item.rentalPoint.address).join(', ')
    : 'Пункт не указан'

  return {
    uuid: product.id,
    name: product.name,
    SKU: product.SKU,
    dailyPrice: product.dailyPrice,
    deposit: product.deposit,
    rentPointName,
    subcategoryName: product.subCategory.name,
    photoURL: product.photo
  }
}

export default defineEventHandler(async (event): Promise<AdminProductSearchResponse> => {
  const dto = normalizeSearchDto(await readBody<ProductSearchDto>(event))
  const products = await prisma.product.findMany({
    where: {
      subCategoryId: dto.subcategoryUUID,
      subCategory: {
        categoryId: dto.categoryUUID
      },
      ...buildSearchWhere(dto.searchType, dto.query)
    },
    orderBy: [
      {
        name: 'asc'
      },
      {
        createdAt: 'desc'
      }
    ],
    take: MAX_RESULTS,
    select: {
      id: true,
      name: true,
      SKU: true,
      dailyPrice: true,
      deposit: true,
      photo: true,
      subCategory: {
        select: {
          name: true
        }
      },
      availableIn: {
        take: 3,
        orderBy: {
          rentalPoint: {
            address: 'asc'
          }
        },
        select: {
          rentalPoint: {
            select: {
              address: true
            }
          }
        }
      }
    }
  })

  return {
    items: products.map(mapProductItem)
  }
})
