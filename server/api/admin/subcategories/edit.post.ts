import type {
  AdminEditSubCategoryDto,
  AdminSubCategoryResponse
} from '#shared/types/admin/subcategory-crud'

import { prisma } from '#server/shared/prisma'

function normalizeText(value: unknown) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim()
}

export default defineEventHandler(async (event): Promise<AdminSubCategoryResponse> => {
  const dto = await readBody<AdminEditSubCategoryDto>(event)
  const id = normalizeText(dto?.id)
  const name = normalizeText(dto?.name)
  const categoryId = normalizeText(dto?.categoryId)
  const slug = normalizeText(dto?.slug)

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор подкатегории.'
    })
  }

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите название подкатегории.'
    })
  }

  if (!categoryId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите категорию для подкатегории.'
    })
  }

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите slug подкатегории.'
    })
  }

  const [existingSubCategory, category] = await Promise.all([
    prisma.subCategory.findUnique({
      where: {
        id
      },
      select: {
        id: true,
        name: true,
        slug: true,
        categoryId: true,
        _count: {
          select: {
            products: true
          }
        }
      }
    }),
    prisma.category.findUnique({
      where: {
        id: categoryId
      },
      select: {
        id: true
      }
    })
  ])

  if (!existingSubCategory) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Подкатегория не найдена.'
    })
  }

  if (!category) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория не найдена.'
    })
  }

  const [duplicateSubCategory, duplicateSlug] = await Promise.all([
    prisma.subCategory.findFirst({
      where: {
        id: {
          not: id
        },
        categoryId,
        name
      },
      select: {
        id: true
      }
    }),
    prisma.subCategory.findFirst({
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

  if (duplicateSubCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Подкатегория с таким названием уже есть в выбранной категории.'
    })
  }

  if (duplicateSlug) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Подкатегория с таким slug уже существует.'
    })
  }

  const subCategory = await prisma.subCategory.update({
    where: {
      id
    },
    data: {
      name,
      categoryId,
      slug
    },
    select: {
      id: true,
      name: true,
      slug: true,
      categoryId: true,
      _count: {
        select: {
          products: true
        }
      }
    }
  })

  return {
    id: subCategory.id,
    name: subCategory.name,
    slug: subCategory.slug,
    categoryId: subCategory.categoryId,
    productCount: subCategory._count.products
  }
})
