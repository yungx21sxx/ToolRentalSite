import type { ShopSimilarProductsResponse } from '#shared/types/client/response/shop-product.response'

import { prisma } from '../../../shared/prisma'

const SIMILAR_PRODUCTS_LIMIT = 15

function normalizeNullableString(value: unknown) {
  const normalizedValue = Array.isArray(value) ? value[0] : value

  if (typeof normalizedValue !== 'string') {
    return null
  }

  return normalizedValue.trim() || null
}

export default defineEventHandler(async (event): Promise<ShopSimilarProductsResponse> => {
  const productId = normalizeNullableString(getQuery(event).productId)

  if (!productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const currentProduct = await prisma.product.findFirst({
    where: {
      id: productId,
      forSale: true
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
    forSale: true
  }

  const [totalCount, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: [
        { createdAt: 'desc' },
        { name: 'asc' }
      ],
      take: SIMILAR_PRODUCTS_LIMIT,
      select: {
        id: true,
        name: true,
        slug: true,
        SKU: true,
        photo: true,
        salePrice: true,
        saleStock: true
      }
    })
  ])

  return {
    totalCount,
    items: products.map(product => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      SKU: product.SKU ?? '',
      photo: product.photo,
      salePrice: product.salePrice,
      isAvailable: product.saleStock > 0
    }))
  }
})
