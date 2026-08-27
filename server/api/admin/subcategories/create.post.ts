import type {
  AdminCreateSubCategoryDto,
  AdminSubCategoryResponse
} from '#shared/types/admin/subcategory-crud'

import { createUniqueSubCategorySlug } from '#server/modules/admin/categories/slug'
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

  const existingSubCategory = await prisma.subCategory.findFirst({
    where: {
      categoryId,
      name
    },
    select: {
      id: true
    }
  })

  if (existingSubCategory) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Подкатегория с таким названием уже есть в выбранной категории.'
    })
  }

  const slug = await createUniqueSubCategorySlug(categoryId, name)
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
