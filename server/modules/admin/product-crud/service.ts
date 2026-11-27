import type {
  NormalizedAdminEditProductPayload,
  NormalizedAdminProductPayload
} from '#server/modules/admin/product-crud/types'
import type {
  AdminProductFormResponse,
  AdminProductUpsertResponse
} from '#shared/types/admin/product-crud'

import { writeActivityLog } from '#server/modules/admin/activity-log/service'
import { createProductSnapshot } from '#server/modules/admin/product-snapshot/service'
import { prisma } from '#server/shared/prisma'

async function loadFormOptions() {
  const [categories, subCategories, rentalPoints] = await Promise.all([
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        subCategories: {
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
      },
      orderBy: {
        name: 'asc'
      }
    }),
    prisma.subCategory.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: [
        {
          category: {
            name: 'asc'
          }
        },
        {
          name: 'asc'
        }
      ]
    }),
    prisma.rentalPoint.findMany({
      select: {
        id: true,
        label: true,
        address: true,
        lat: true,
        lng: true
      },
      orderBy: {
        address: 'asc'
      }
    })
  ])

  return {
    categories: categories.map(category => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      productCount: category.subCategories.reduce((total, subCategory) => {
        return total + subCategory._count.products
      }, 0),
      subCategories: category.subCategories.map(subCategory => ({
        id: subCategory.id,
        name: subCategory.name,
        slug: subCategory.slug,
        productCount: subCategory._count.products
      }))
    })),
    subCategories: subCategories.map(subCategory => ({
      value: subCategory.id,
      label: `${subCategory.category.name} / ${subCategory.name}`,
      name: subCategory.name,
      slug: subCategory.slug,
      categoryId: subCategory.category.id,
      categoryName: subCategory.category.name,
      categorySlug: subCategory.category.slug
    })),
    rentalPoints: rentalPoints.map(rentalPoint => ({
      value: rentalPoint.id,
      label: rentalPoint.label,
      address: rentalPoint.address,
      lat: rentalPoint.lat,
      lng: rentalPoint.lng
    }))
  }
}

async function validateAdminProductPayload(
  payload: NormalizedAdminProductPayload,
  currentProductId?: string
) {
  const rentalPointIds = payload.rentalPoints.map(item => item.rentalPointId)
  const photoIds = payload.photos.map(photo => photo.id)

  const [subCategory, rentalPoints, photos] = await Promise.all([
    prisma.subCategory.findUnique({
      where: {
        id: payload.subCategoryId
      },
      select: {
        id: true
      }
    }),
    prisma.rentalPoint.findMany({
      where: {
        id: {
          in: rentalPointIds
        }
      },
      select: {
        id: true
      }
    }),
    prisma.photo.findMany({
      where: {
        id: {
          in: photoIds
        }
      },
      select: {
        id: true,
        productId: true
      }
    })
  ])

  if (!subCategory) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранная подкатегория не найдена.'
    })
  }

  if (rentalPoints.length !== rentalPointIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Один или несколько пунктов проката не найдены.'
    })
  }

  if (photos.length !== photoIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Одна или несколько фотографий не найдены.'
    })
  }

  if (payload.slug) {
    const existingSlug = await prisma.product.findFirst({
      where: {
        slug: payload.slug,
        ...(currentProductId ? { id: { not: currentProductId } } : {})
      },
      select: { id: true }
    })

    if (existingSlug) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Такой адрес карточки продажи уже занят.'
      })
    }
  }

  if (!currentProductId) {
    const hasBoundPhotos = photos.some(photo => photo.productId !== null)

    if (hasBoundPhotos) {
      throw createError({
        statusCode: 400,
        statusMessage: 'При создании товара можно использовать только не привязанные фотографии.'
      })
    }

    return
  }

  const existingProduct = await prisma.product.findUnique({
    where: {
      id: currentProductId
    },
    select: {
      id: true
    }
  })

  if (!existingProduct) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден.'
    })
  }

  const hasForeignPhoto = photos.some((photo) => {
    return photo.productId !== null && photo.productId !== currentProductId
  })

  if (hasForeignPhoto) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя привязать к товару фотографии другого товара.'
    })
  }
}

function buildAvailableInRows(payload: NormalizedAdminProductPayload) {
  return payload.rentalPoints.map(rentalPoint => ({
    rentalPointId: rentalPoint.rentalPointId,
    stockQuantity: rentalPoint.stockQuantity,
    isActive: rentalPoint.isActive,
    saleStock: rentalPoint.saleStock,
    saleActive: rentalPoint.saleActive
  }))
}

function buildPhotoRows(payload: NormalizedAdminProductPayload) {
  return payload.photos.map((photo, index) => ({
    id: photo.id,
    position: index
  }))
}

function formatLogMoney(value: number) {
  return `${new Intl.NumberFormat('ru-RU').format(value)} ₽`
}

function textValue(value: string | null | undefined) {
  return value?.trim() || '—'
}

function boolValue(value: boolean) {
  return value ? 'Да' : 'Нет'
}

function describeHtml(value: string | null | undefined) {
  const normalized = value?.replace(/\s+/g, ' ').trim() || ''

  if (!normalized) {
    return '—'
  }

  return normalized.length > 120 ? `${normalized.slice(0, 120)}…` : normalized
}

function describePhotos(photos: Array<{ id: string }>) {
  if (!photos.length) {
    return 'нет'
  }

  return `${photos.length} шт.: ${photos.map(photo => photo.id).join(', ')}`
}

function describeRentalPoints(
  points: Array<{
    label: string
    stockQuantity: number
    isActive: boolean
    saleStock: number
    saleActive: boolean
  }>
) {
  if (!points.length) {
    return '—'
  }

  return [...points]
    .sort((left, right) => left.label.localeCompare(right.label, 'ru'))
    .map((point) => {
      const rentPart = `аренда ${point.stockQuantity}${point.isActive ? '' : ' выкл.'}`
      const salePart = `продажа ${point.saleStock}${point.saleActive ? '' : ' выкл.'}`

      return `${point.label} (${rentPart}, ${salePart})`
    })
    .join('; ')
}

function addFieldChange(changes: string[], label: string, from: string, to: string) {
  if (from === to) {
    return
  }

  changes.push(label)
}

function buildProductActivityChanges(
  existing: {
    name: string
    SKU: string | null
    InventoryNumber: string | null
    subCategoryId: string
    subCategoryLabel: string
    descriptionHTML: string | null
    deposit: number
    dailyPrice: number
    purchasePrice: number
    forRent: boolean
    forSale: boolean
    salePrice: number
    saleStock: number
    slug: string | null
    photos: Array<{ id: string }>
    rentalPoints: Array<{
      label: string
      stockQuantity: number
      isActive: boolean
      saleStock: number
      saleActive: boolean
    }>
  },
  payload: NormalizedAdminEditProductPayload,
  nextSubCategoryLabel: string,
  rentalPointLabelById: Map<string, string>
) {
  const changes: string[] = []
  const nextRentalPoints = payload.rentalPoints.map(point => ({
    label: rentalPointLabelById.get(point.rentalPointId) || point.rentalPointId,
    stockQuantity: point.stockQuantity,
    isActive: point.isActive,
    saleStock: point.saleStock,
    saleActive: point.saleActive
  }))

  addFieldChange(changes, 'Название', textValue(existing.name), textValue(payload.name))
  addFieldChange(changes, 'Артикул', textValue(existing.SKU), textValue(payload.SKU))
  addFieldChange(changes, 'Инв. номер', textValue(existing.InventoryNumber), textValue(payload.InventoryNumber))
  addFieldChange(changes, 'Подкатегория', textValue(existing.subCategoryLabel), textValue(nextSubCategoryLabel))
  addFieldChange(changes, 'Описание', describeHtml(existing.descriptionHTML), describeHtml(payload.descriptionHTML))
  addFieldChange(changes, 'Залог', formatLogMoney(existing.deposit), formatLogMoney(payload.deposit))
  addFieldChange(changes, 'Суточная цена', formatLogMoney(existing.dailyPrice), formatLogMoney(payload.dailyPrice))
  addFieldChange(changes, 'Закупочная цена', formatLogMoney(existing.purchasePrice), formatLogMoney(payload.purchasePrice))
  addFieldChange(changes, 'Для аренды', boolValue(existing.forRent), boolValue(payload.forRent))
  addFieldChange(changes, 'Для продажи', boolValue(existing.forSale), boolValue(payload.forSale))
  addFieldChange(changes, 'Цена продажи', formatLogMoney(existing.salePrice), formatLogMoney(payload.salePrice))
  addFieldChange(changes, 'Остаток продажи', String(existing.saleStock), String(payload.saleStock))
  addFieldChange(changes, 'Slug', textValue(existing.slug), textValue(payload.slug))
  addFieldChange(changes, 'Фото', describePhotos(existing.photos), describePhotos(payload.photos))
  addFieldChange(
    changes,
    'Пункты проката',
    describeRentalPoints(existing.rentalPoints),
    describeRentalPoints(nextRentalPoints)
  )

  return changes
}

export async function getAdminProductFormData(productId?: string): Promise<AdminProductFormResponse> {
  const options = await loadFormOptions()

  if (!productId) {
    return {
      product: null,
      ...options
    }
  }

  const product = await prisma.product.findUnique({
    where: {
      id: productId
    },
    select: {
      id: true,
      name: true,
      SKU: true,
      InventoryNumber: true,
      subCategoryId: true,
      descriptionHTML: true,
      deposit: true,
      dailyPrice: true,
      purchasePrice: true,
      forRent: true,
      forSale: true,
      salePrice: true,
      saleStock: true,
      slug: true,
      photos: {
        select: {
          id: true,
          urlMin: true,
          urlFull: true,
          rotation: true,
          position: true
        },
        orderBy: [
          {
            position: 'asc'
          },
          {
            id: 'asc'
          }
        ]
      },
      availableIn: {
        select: {
          rentalPointId: true,
          stockQuantity: true,
          isActive: true,
          saleStock: true,
          saleActive: true
        }
      }
    }
  })

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден.'
    })
  }

  return {
    product: {
      id: product.id,
      name: product.name,
      SKU: product.SKU ?? '',
      InventoryNumber: product.InventoryNumber ?? '',
      subCategoryId: product.subCategoryId,
      descriptionHTML: product.descriptionHTML,
      deposit: product.deposit,
      dailyPrice: product.dailyPrice,
      purchasePrice: product.purchasePrice,
      forRent: product.forRent,
      forSale: product.forSale,
      salePrice: product.salePrice,
      saleStock: product.saleStock,
      slug: product.slug,
      photos: product.photos,
      rentalPoints: product.availableIn
    },
    ...options
  }
}

export async function createAdminProduct(
  payload: NormalizedAdminProductPayload,
  actorId: string | null
): Promise<AdminProductUpsertResponse> {
  await validateAdminProductPayload(payload)

  const photoRows = buildPhotoRows(payload)
  const coverPhoto = payload.photos[0] ?? null

  const product = await prisma.$transaction(async (tx) => {
    const createdProduct = await tx.product.create({
      data: {
        name: payload.name,
        SKU: payload.SKU,
        InventoryNumber: payload.InventoryNumber,
        subCategoryId: payload.subCategoryId,
        descriptionHTML: payload.descriptionHTML,
        deposit: payload.deposit,
        dailyPrice: payload.dailyPrice,
        purchasePrice: payload.purchasePrice,
        forRent: payload.forRent,
        forSale: payload.forSale,
        salePrice: payload.salePrice,
        saleStock: payload.saleStock,
        slug: payload.slug,
        photo: coverPhoto?.urlMin ?? null,
        availableIn: {
          createMany: {
            data: buildAvailableInRows(payload)
          }
        }
      },
      select: {
        id: true
      }
    })

    await Promise.all(
      photoRows.map(photo => tx.photo.update({
        where: {
          id: photo.id
        },
        data: {
          productId: createdProduct.id,
          position: photo.position
        }
      }))
    )

    await writeActivityLog(tx, {
      actorId,
      action: 'Create',
      entityType: 'Product',
      entityId: createdProduct.id,
      entityLabel: payload.name,
      summary: `Создан товар «${payload.name}»`
    })

    await createProductSnapshot(tx, {
      productId: createdProduct.id,
      actorId,
      action: 'Create'
    })

    return createdProduct
  })

  return {
    id: product.id
  }
}

export async function updateAdminProduct(
  payload: NormalizedAdminEditProductPayload,
  actorId: string | null
): Promise<AdminProductUpsertResponse> {
  await validateAdminProductPayload(payload, payload.id)

  const photoRows = buildPhotoRows(payload)
  const coverPhoto = payload.photos[0] ?? null

  const product = await prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: {
        id: payload.id
      },
      select: {
        name: true,
        SKU: true,
        InventoryNumber: true,
        subCategoryId: true,
        descriptionHTML: true,
        deposit: true,
        dailyPrice: true,
        purchasePrice: true,
        forRent: true,
        forSale: true,
        salePrice: true,
        saleStock: true,
        slug: true,
        subCategory: {
          select: {
            name: true,
            category: {
              select: {
                name: true
              }
            }
          }
        },
        photos: {
          select: {
            id: true
          },
          orderBy: [
            {
              position: 'asc'
            },
            {
              id: 'asc'
            }
          ]
        },
        availableIn: {
          select: {
            rentalPointId: true,
            stockQuantity: true,
            isActive: true,
            saleStock: true,
            saleActive: true,
            rentalPoint: {
              select: {
                label: true
              }
            }
          }
        }
      }
    })

    if (!existing) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Товар не найден.'
      })
    }

    const nextSubCategory = await tx.subCategory.findUnique({
      where: {
        id: payload.subCategoryId
      },
      select: {
        name: true,
        category: {
          select: {
            name: true
          }
        }
      }
    })

    const rentalPointIds = [...new Set(payload.rentalPoints.map(point => point.rentalPointId))]
    const rentalPoints = rentalPointIds.length
      ? await tx.rentalPoint.findMany({
          where: {
            id: {
              in: rentalPointIds
            }
          },
          select: {
            id: true,
            label: true
          }
        })
      : []
    const rentalPointLabelById = new Map(rentalPoints.map(point => [point.id, point.label]))

    const changes = buildProductActivityChanges(
      {
        name: existing.name,
        SKU: existing.SKU,
        InventoryNumber: existing.InventoryNumber,
        subCategoryId: existing.subCategoryId,
        subCategoryLabel: `${existing.subCategory.category.name} / ${existing.subCategory.name}`,
        descriptionHTML: existing.descriptionHTML,
        deposit: existing.deposit,
        dailyPrice: existing.dailyPrice,
        purchasePrice: existing.purchasePrice,
        forRent: existing.forRent,
        forSale: existing.forSale,
        salePrice: existing.salePrice,
        saleStock: existing.saleStock,
        slug: existing.slug,
        photos: existing.photos,
        rentalPoints: existing.availableIn.map(point => ({
          label: point.rentalPoint.label,
          stockQuantity: point.stockQuantity,
          isActive: point.isActive,
          saleStock: point.saleStock,
          saleActive: point.saleActive
        }))
      },
      payload,
      nextSubCategory
        ? `${nextSubCategory.category.name} / ${nextSubCategory.name}`
        : payload.subCategoryId,
      rentalPointLabelById
    )

    const detachedPhotos = await tx.photo.findMany({
      where: {
        productId: payload.id,
        id: {
          notIn: photoRows.map(photo => photo.id)
        }
      },
      select: {
        id: true
      }
    })

    await Promise.all(
      detachedPhotos.map(photo => tx.photo.update({
        where: {
          id: photo.id
        },
        data: {
          product: {
            disconnect: true
          }
        }
      }))
    )

    await Promise.all(
      photoRows.map(photo => tx.photo.update({
        where: {
          id: photo.id
        },
        data: {
          productId: payload.id,
          position: photo.position
        }
      }))
    )

    const updatedProduct = await tx.product.update({
      where: {
        id: payload.id
      },
      data: {
        name: payload.name,
        SKU: payload.SKU,
        InventoryNumber: payload.InventoryNumber,
        subCategoryId: payload.subCategoryId,
        descriptionHTML: payload.descriptionHTML,
        deposit: payload.deposit,
        dailyPrice: payload.dailyPrice,
        purchasePrice: payload.purchasePrice,
        forRent: payload.forRent,
        forSale: payload.forSale,
        salePrice: payload.salePrice,
        saleStock: payload.saleStock,
        slug: payload.slug,
        photo: coverPhoto?.urlMin ?? null,
        availableIn: {
          deleteMany: {},
          createMany: {
            data: buildAvailableInRows(payload)
          }
        }
      },
      select: {
        id: true
      }
    })

    await writeActivityLog(tx, {
      actorId,
      action: 'Update',
      entityType: 'Product',
      entityId: payload.id,
      entityLabel: payload.name,
      summary: changes.length
        ? `Изменены поля: ${changes.join(', ')}`
        : `Изменён товар «${payload.name}»: поля не менялись`
    })

    await createProductSnapshot(tx, {
      productId: payload.id,
      actorId,
      action: 'Update'
    })

    return updatedProduct
  })

  return {
    id: product.id
  }
}

export async function deleteAdminProduct(
  productId: string,
  actorId: string | null
): Promise<AdminProductUpsertResponse> {
  const normalizedProductId = productId.trim()

  if (!normalizedProductId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара.'
    })
  }

  const product = await prisma.product.findUnique({
    where: {
      id: normalizedProductId
    },
    select: {
      id: true,
      name: true,
      bookingItems: {
        take: 1,
        select: {
          bookingId: true
        }
      }
    }
  })

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден.'
    })
  }

  if (product.bookingItems.length > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя удалить товар, который уже участвует в бронированиях.'
    })
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({
      where: {
        id: normalizedProductId
      }
    })

    await writeActivityLog(tx, {
      actorId,
      action: 'Delete',
      entityType: 'Product',
      entityId: product.id,
      entityLabel: product.name,
      summary: `Удалён товар «${product.name}»`
    })
  })

  return {
    id: product.id
  }
}
