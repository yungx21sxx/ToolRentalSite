import type {
  AdminCategoryResponse,
  AdminEditCategoryDto
} from '#shared/types/admin/category-crud'

import { prisma } from '#server/shared/prisma'

function normalizeText(value: unknown) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export default defineEventHandler(async (event): Promise<AdminCategoryResponse> => {
  const dto = await readBody<AdminEditCategoryDto>(event)
  const id = normalizeText(dto?.id)
  const name = normalizeText(dto?.name)
  const slug = normalizeText(dto?.slug)

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор категории.'
    })
  }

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

  const existingCategory = await prisma.category.findUnique({
    where: {
      id
    },
    select: {
      id: true,
      name: true,
      slug: true,
      subCategories: {
        select: {
          _count: {
            select: {
              products: true
            }
          }
        }
      }
    }
  })

  if (!existingCategory) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория не найдена.'
    })
  }

  const [duplicateCategory, duplicateSlug] = await Promise.all([
    prisma.category.findFirst({
      where: {
        id: {
          not: id
        },
        name
      },
      select: {
        id: true
      }
    }),
    prisma.category.findFirst({
      where: {
        id: {
          not: id
        },
        slug
      },
      select: {
        id: true
      }
    })
  ])

  if (duplicateCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Категория с таким названием уже существует.'
    })
  }

  if (duplicateSlug) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Категория с таким slug уже существует.'
    })
  }

  const category = await prisma.category.update({
    where: {
      id
    },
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

  const productCount = existingCategory.subCategories.reduce((total, subCategory) => {
    return total + subCategory._count.products
  }, 0)

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    productCount
  }
})
