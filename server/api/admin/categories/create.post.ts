import type {
  AdminCategoryResponse,
  AdminCreateCategoryDto
} from '#shared/types/admin/category-crud'

import { createUniqueCategorySlug } from '#server/modules/admin/categories/slug'
import { prisma } from '#server/shared/prisma'

function normalizeCategoryName(value: unknown) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export default defineEventHandler(async (event): Promise<AdminCategoryResponse> => {
  const dto = await readBody<AdminCreateCategoryDto>(event)
  const name = normalizeCategoryName(dto?.name)

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите название категории.'
    })
  }

  const existingCategory = await prisma.category.findFirst({
    where: {
      name
    },
    select: {
      id: true
    }
  })

  if (existingCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Категория с таким названием уже существует.'
    })
  }

  const slug = await createUniqueCategorySlug(name)
  const category = await prisma.category.create({
    data: {
      name,
      slug
    },
    select: {
      id: true,
      name: true,
      slug: true
    }
  })

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    productCount: 0
  }
})
