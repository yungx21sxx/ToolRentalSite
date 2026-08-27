import type { AdminDeleteCategoryResponse } from '#shared/types/admin/category-crud'

import { prisma } from '#server/shared/prisma'

export default defineEventHandler(async (event): Promise<AdminDeleteCategoryResponse> => {
  const categoryId = getRouterParam(event, 'uuid')?.trim()

  if (!categoryId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор категории.'
    })
  }

  const category = await prisma.category.findUnique({
    where: {
      id: categoryId
    },
    select: {
      id: true,
      subCategories: {
        select: {
          id: true,
          _count: {
            select: {
              products: true
            }
          }
        }
      }
    }
  })

  if (!category) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория не найдена.'
    })
  }

  const productCount = category.subCategories.reduce((total, subCategory) => {
    return total + subCategory._count.products
  }, 0)

  if (productCount > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя удалить категорию, пока в ней есть товары.'
    })
  }

  await prisma.$transaction(async (tx) => {
    await tx.subCategory.deleteMany({
      where: {
        categoryId: category.id
      }
    })

    await tx.category.delete({
      where: {
        id: category.id
      }
    })
  })

  return {
    id: category.id
  }
})
