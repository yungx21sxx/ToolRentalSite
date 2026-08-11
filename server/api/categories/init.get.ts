import { prisma } from '../../shared/prisma'

export default defineEventHandler(async () => {
  const categories = await prisma.category.findMany({
    where: {
      subCategories: {
        some: {
          products: {
            some: {}
          }
        }
      }
    },
    select: {
      id: true,
      name: true,
      slug: true,
      subCategories: {
        where: {
          products: {
            some: {}
          }
        },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: {
            select: {
              products: true
            }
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
        .sort((left, right) => right.productCount - left.productCount)

      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        productCount: subCategories.reduce((total, subCategory) => total + subCategory.productCount, 0),
        subCategories
      }
    })
    .sort((left, right) => right.productCount - left.productCount)
})
