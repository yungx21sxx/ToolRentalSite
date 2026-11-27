import type { ProductSnapshotActionName } from '#shared/types/admin/response/product-snapshots.response'
import type { Prisma, ProductSnapshotAction } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'

export interface CreateProductSnapshotInput {
  productId: string
  actorId: string | null
  action: ProductSnapshotActionName
}

function buildActorName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

export async function createProductSnapshot(
  tx: Prisma.TransactionClient,
  input: CreateProductSnapshotInput
) {
  const product = await tx.product.findUnique({
    where: {
      id: input.productId
    },
    select: {
      name: true,
      SKU: true,
      InventoryNumber: true,
      subCategoryId: true,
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
      descriptionHTML: true,
      deposit: true,
      dailyPrice: true,
      purchasePrice: true,
      forRent: true,
      forSale: true,
      salePrice: true,
      saleStock: true,
      slug: true,
      photo: true,
      mock: true,
      externalId: true,
      availableIn: {
        select: {
          rentalPointId: true,
          stockQuantity: true,
          isActive: true,
          saleStock: true,
          saleActive: true
        }
      },
      photos: {
        orderBy: [
          { position: 'asc' },
          { id: 'asc' }
        ],
        select: {
          id: true,
          urlMin: true,
          urlFull: true,
          rotation: true,
          position: true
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

  let actorId: string | null = null
  let actorName: string | null = null

  if (input.actorId) {
    const actor = await tx.user.findUnique({
      where: {
        id: input.actorId
      },
      select: {
        name: true,
        surname: true,
        patronymic: true
      }
    })

    if (actor) {
      actorId = input.actorId
      actorName = buildActorName(actor.name, actor.surname, actor.patronymic) || null
    }
  }

  await tx.productSnapshot.create({
    data: {
      productId: input.productId,
      name: product.name,
      SKU: product.SKU,
      InventoryNumber: product.InventoryNumber,
      subCategoryId: product.subCategoryId,
      subCategoryLabel: `${product.subCategory.category.name} / ${product.subCategory.name}`,
      descriptionHTML: product.descriptionHTML,
      deposit: product.deposit,
      dailyPrice: product.dailyPrice,
      purchasePrice: product.purchasePrice,
      forRent: product.forRent,
      forSale: product.forSale,
      salePrice: product.salePrice,
      saleStock: product.saleStock,
      slug: product.slug,
      photo: product.photo,
      mock: product.mock,
      externalId: product.externalId,
      actorId,
      actorName,
      action: input.action as ProductSnapshotAction,
      availableIn: product.availableIn.length
        ? {
            createMany: {
              data: product.availableIn.map(point => ({
                rentalPointId: point.rentalPointId,
                stockQuantity: point.stockQuantity,
                isActive: point.isActive,
                saleStock: point.saleStock,
                saleActive: point.saleActive
              }))
            }
          }
        : undefined,
      photos: product.photos.length
        ? {
            createMany: {
              data: product.photos.map(photo => ({
                photoId: photo.id,
                urlMin: photo.urlMin,
                urlFull: photo.urlFull,
                rotation: photo.rotation,
                position: photo.position
              }))
            }
          }
        : undefined
    }
  })
}

export async function recordProductSnapshot(input: CreateProductSnapshotInput) {
  await prisma.$transaction(async (tx) => {
    await createProductSnapshot(tx, input)
  })
}
