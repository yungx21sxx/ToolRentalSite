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

  const productWhere = getCatalogAvailabilityWhere(dto)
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
          productCount: subCategory._count.products
        }))
        .filter(subCategory => subCategory.productCount > 0)
        .sort((left, right) => right.productCount - left.productCount)

      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        productCount: subCategories.reduce((total, subCategory) => total + subCategory.productCount, 0),
        subCategories
      }
    })
    .filter(category => category.productCount > 0)
    .sort((left, right) => right.productCount - left.productCount)
})
