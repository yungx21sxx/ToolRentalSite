import type { ShopHomeProductsResponse, ShopSimilarProductItem } from '#shared/types/client/response/shop-product.response'

import { prisma } from '../../shared/prisma'

const CATEGORY_LIMIT = 5
const PRODUCT_LIMIT = 15

function popularity(bookingCount: number, saleCount: number) {
  return bookingCount + saleCount
}

export default defineEventHandler(async (): Promise<ShopHomeProductsResponse> => {
  const products = await prisma.product.findMany({
    where: {
      forSale: true
    },
    select: {
      id: true,
      name: true,
      slug: true,
      SKU: true,
      photo: true,
      salePrice: true,
      saleStock: true,
      subCategory: {
        select: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true
            }
          }
        }
      },
      _count: {
        select: {
          bookingItems: true,
          saleOrderItems: true
        }
      }
    }
  })

  const groups = new Map<string, {
    id: string
    name: string
    slug: string
    score: number
    products: typeof products
  }>()

  for (const product of products) {
    const category = product.subCategory.category
    const score = popularity(product._count.bookingItems, product._count.saleOrderItems)
    const group = groups.get(category.id) ?? {
      id: category.id,
      name: category.name,
      slug: category.slug,
      score: 0,
      products: []
    }

    group.score += score
    group.products.push(product)
    groups.set(category.id, group)
  }

  const categories = [...groups.values()]
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name, 'ru'))
    .slice(0, CATEGORY_LIMIT)
    .map((group) => {
      const items: ShopSimilarProductItem[] = [...group.products]
        .sort((left, right) => {
          const leftScore = popularity(left._count.bookingItems, left._count.saleOrderItems)
          const rightScore = popularity(right._count.bookingItems, right._count.saleOrderItems)

          return rightScore - leftScore || left.name.localeCompare(right.name, 'ru')
        })
        .slice(0, PRODUCT_LIMIT)
        .map(product => ({
          id: product.id,
          slug: product.slug,
          name: product.name,
          SKU: product.SKU ?? '',
          photo: product.photo,
          salePrice: product.salePrice,
          isAvailable: product.saleStock > 0
        }))

      return {
        id: group.id,
        name: group.name,
        slug: group.slug,
        totalCount: group.products.length,
        items
      }
    })

  return { categories }
})
