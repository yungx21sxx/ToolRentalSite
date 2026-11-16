import type { CatalogCategoriesFetchDto } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CategoriesInitResponse } from '#shared/types/client/response/categories-init.response'
import { prisma } from '../../shared/prisma'
import { getCatalogAvailabilityWhere } from '../../utils/catalog-availability'

export default defineEventHandler(async (event): Promise<CategoriesInitResponse> => {
  const dto = await readBody<CatalogCategoriesFetchDto>(event)

  if (!dto || (dto.orderType !== 'delivery' && dto.orderType !== 'self-pickup')
    || (dto.rentalPointId != null && typeof dto.rentalPointId !== 'string')) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры категорий каталога'
    })
  }

  const mode = dto.mode === 'sale' ? 'sale' : 'rent'
  const productWhere = mode === 'sale'
    ? { forSale: true, saleStock: { gt: 0 } }
    : { forRent: true, ...getCatalogAvailabilityWhere(dto) }
  const categories = await prisma.category.findMany({
    where: {
      subCategories: {
        some: { products: { some: productWhere } }
      }
    },
    select: {
      id: true,
      name: true,
      slug: true,
      subCategories: {
        where: { products: { some: productWhere } },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: {
            select: { products: { where: productWhere } }
          }
        }
      }
    }
  })

  return categories
    .map((category) => {
      const subCategories = category.subCategories
        .map(subCategory => ({
          id: subCategory.id,
          name: subCategory.name,
          slug: subCategory.slug,
          productCount: {
            rent: mode === 'rent' ? subCategory._count.products : 0,
            sale: mode === 'sale' ? subCategory._count.products : 0
          }
        }))
        .filter(subCategory => subCategory.productCount[mode] > 0)
        .sort((left, right) => right.productCount[mode] - left.productCount[mode])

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
    .filter(category => category.productCount[mode] > 0)
    .sort((left, right) => right.productCount[mode] - left.productCount[mode])
})
