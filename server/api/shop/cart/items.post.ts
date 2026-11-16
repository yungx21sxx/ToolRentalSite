import type { ShopCartFetchDto } from '#shared/types/client/dto/shop-cart-fetch.dto'
import type { ShopCartResponse } from '#shared/types/client/response/shop-cart.response'

import { prisma } from '../../../shared/prisma'

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

function getEmptyResponse(): ShopCartResponse {
  return {
    items: [],
    summary: {
      totalAmount: 0,
      totalPrice: 0
    },
    missingProductIds: []
  }
}

export default defineEventHandler(async (event): Promise<ShopCartResponse> => {
  const dto = await readBody<ShopCartFetchDto>(event)
  const aggregatedItems = new Map<string, number>()

  for (const item of dto.items ?? []) {
    const slug = item.slug?.trim()

    if (!slug) {
      continue
    }

    aggregatedItems.set(
      slug,
      (aggregatedItems.get(slug) ?? 0) + normalizePositiveInteger(item.amount, 1)
    )
  }

  const normalizedItems = Array.from(aggregatedItems.entries()).map(([slug, amount]) => ({
    slug,
    amount
  }))

  if (normalizedItems.length === 0) {
    return getEmptyResponse()
  }

  const productIds = normalizedItems.map(item => item.slug)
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
      SKU: true,
      photo: true,
      salePrice: true,
      saleStock: true
    }
  })
  const productMap = new Map(products.map(product => [product.id, product]))
  const missingProductIds = productIds.filter(productId => !productMap.has(productId))
  const items = normalizedItems.flatMap((item) => {
    const product = productMap.get(item.slug)

    if (!product) {
      return []
    }

    return [{
      id: product.id,
      name: product.name,
      SKU: product.SKU ?? '',
      photo: product.photo,
      salePrice: product.salePrice,
      amount: item.amount,
      totalPrice: product.salePrice * item.amount,
      saleStock: product.saleStock,
      isAvailable: product.saleStock >= item.amount
    }]
  })

  return {
    items,
    summary: {
      totalAmount: items.reduce((total, item) => total + item.amount, 0),
      totalPrice: items.reduce((total, item) => total + item.totalPrice, 0)
    },
    missingProductIds
  }
})
