import type { AdminDeleteSubCategoryResponse } from '#shared/types/admin/subcategory-crud'

import { prisma } from '#server/shared/prisma'

export default defineEventHandler(async (event): Promise<AdminDeleteSubCategoryResponse> => {
  const subCategoryId = getRouterParam(event, 'uuid')?.trim()

  if (!subCategoryId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор подкатегории.'
    })
  }

  const subCategory = await prisma.subCategory.findUnique({
    where: {
      id: subCategoryId
    },
    select: {
      id: true,
      _count: {
        select: {
          products: true
        }
      }
    }
  })

  if (!subCategory) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Подкатегория не найдена.'
    })
  }

  if (subCategory._count.products > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя удалить подкатегорию, пока в ней есть товары.'
    })
  }

  await prisma.subCategory.delete({
    where: {
      id: subCategory.id
    }
  })

  return {
    id: subCategory.id
  }
})
