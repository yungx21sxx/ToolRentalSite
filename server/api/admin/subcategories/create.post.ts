import type {
  AdminCreateSubCategoryDto,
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
  const dto = await readBody<AdminCreateSubCategoryDto>(event)
  const name = normalizeText(dto?.name)
  const categoryId = normalizeText(dto?.categoryId)
  const slug = normalizeText(dto?.slug)

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите название подкатегории.'
    })
  }

  if (!categoryId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите категорию для новой подкатегории.'
    })
  }

  if (!slug) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите slug подкатегории.'
    })
  }

  const category = await prisma.category.findUnique({
    where: {
      id: categoryId
    },
    select: {
      id: true
    }
  })

  if (!category) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория не найдена.'
    })
  }

  const [existingSubCategory, existingSlug] = await Promise.all([
    prisma.subCategory.findFirst({
      where: {
        categoryId,
        name
      },
      select: {
        id: true
      }
    }),
    prisma.subCategory.findFirst({
      where: {
        slug
      },
      select: {
        id: true
      }
    })
  ])

  if (existingSubCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Подкатегория с таким названием уже есть в выбранной категории.'
    })
  }

  if (existingSlug) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Подкатегория с таким slug уже существует.'
    })
  }

  const subCategory = await prisma.subCategory.create({
    data: {
      name,
      slug,
      categoryId
    },
    select: {
      id: true,
      name: true,
      slug: true,
      categoryId: true
    }
  })

  return {
    id: subCategory.id,
    name: subCategory.name,
    slug: subCategory.slug,
    categoryId: subCategory.categoryId,
    productCount: 0
  }
})
