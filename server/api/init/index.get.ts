import type { SiteInitResponse } from '#shared/types/client/response/categories-init.response'
import { getDeliverySettings } from '#server/modules/delivery-settings/service'
import { prisma } from '#server/shared/prisma'

export default defineEventHandler(async (): Promise<SiteInitResponse> => {
  const [categories, rentalPoints, rentCounts, saleCounts, deliverySettings] = await Promise.all([
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        subCategories: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      }
    }),
    prisma.rentalPoint.findMany({
      select: {
        id: true,
        label: true,
        address: true
      }
    }),
    prisma.product.groupBy({
      by: ['subCategoryId'],
      where: { forRent: true },
      _count: { _all: true }
    }),
    prisma.product.groupBy({
      by: ['subCategoryId'],
      where: { forSale: true },
      _count: { _all: true }
    }),
    getDeliverySettings()
  ])

  const rentBySubCategory = new Map(rentCounts.map(row => [row.subCategoryId, row._count._all]))
  const saleBySubCategory = new Map(saleCounts.map(row => [row.subCategoryId, row._count._all]))

  return {
    rentalPoints,
    deliverySettings,
    categories: categories
      .map((category) => {
        const subCategories = category.subCategories
          .map(subCategory => ({
            id: subCategory.id,
            name: subCategory.name,
            slug: subCategory.slug,
            productCount: {
              rent: rentBySubCategory.get(subCategory.id) ?? 0,
              sale: saleBySubCategory.get(subCategory.id) ?? 0
            }
          }))
          .filter(subCategory => subCategory.productCount.rent > 0 || subCategory.productCount.sale > 0)
          .sort((left, right) => {
            return (right.productCount.rent + right.productCount.sale) - (left.productCount.rent + left.productCount.sale)
          })

        return {
          id: category.id,
          name: category.name,
          slug: category.slug,
          productCount: subCategories.reduce((total, subCategory) => ({
            rent: total.rent + subCategory.productCount.rent,
            sale: total.sale + subCategory.productCount.sale
          }), { rent: 0, sale: 0 }),
          subCategories
        }
      })
      .filter(category => category.productCount.rent > 0 || category.productCount.sale > 0)
      .sort((left, right) => {
        return (right.productCount.rent + right.productCount.sale) - (left.productCount.rent + left.productCount.sale)
      })
  }
})
