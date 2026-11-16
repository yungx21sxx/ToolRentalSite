import type {
  AdminCategoryResponse,
  AdminCreateCategoryDto
} from '#shared/types/admin/category-crud'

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
  const slug = normalizeCategoryName(dto?.slug)

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите название категории.'
    })
  }

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите slug категории.'
    })
  }

  const [existingCategory, existingSlug] = await Promise.all([
    prisma.category.findFirst({
      where: {
        name
      },
      select: {
        id: true
      }
    }),
    prisma.category.findFirst({
      where: {
        slug
      },
      select: {
        id: true
      }
    })
  ])

  if (existingCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Категория с таким названием уже существует.'
    })
  }

  if (existingSlug) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Категория с таким slug уже существует.'
    })
  }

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
