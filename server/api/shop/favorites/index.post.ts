import type { ShopFavoritesFetchDto } from '#shared/types/client/dto/shop-favorites-fetch.dto'
import type { ShopFavoritesResponse } from '#shared/types/client/response/shop-favorites.response'

import { prisma } from '../../../shared/prisma'

export default defineEventHandler(async (event): Promise<ShopFavoritesResponse> => {
  const dto = await readBody<ShopFavoritesFetchDto>(event)
  const productIds = Array.from(new Set(
    (dto.slugs ?? [])
      .map(slug => slug.trim())
      .filter(Boolean)
  ))

  if (productIds.length === 0) {
    return {
      items: [],
      missingProductIds: []
    }
  }

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: productIds
      },
      forSale: true
    },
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
  const productsById = new Map(products.map(product => [product.id, product]))

  return {
    items: productIds.flatMap((productId) => {
      const product = productsById.get(productId)

      if (!product) {
        return []
      }

      return [{
        id: product.id,
        slug: product.slug,
        name: product.name,
        SKU: product.SKU ?? '',
        photo: product.photo,
        salePrice: product.salePrice,
        isAvailable: product.saleStock > 0
      }]
    }),
    missingProductIds: productIds.filter(productId => !productsById.has(productId))
  }
})
