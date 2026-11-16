import type { ShopProductResponse } from '#shared/types/client/response/shop-product.response'

import { prisma } from '../../../shared/prisma'

export default defineEventHandler(async (event): Promise<ShopProductResponse> => {
  const uuid = getRouterParam(event, 'uuid')?.trim()

  if (!uuid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const product = await prisma.product.findFirst({
    where: {
      id: uuid
    },
    select: {
      id: true,
      name: true,
      slug: true,
      SKU: true,
      forSale: true,
      photo: true,
      photos: {
        select: {
          id: true,
          urlMin: true,
          urlFull: true,
          rotation: true,
          position: true
        },
        orderBy: [
          { position: 'asc' },
          { id: 'asc' }
        ]
      },
      descriptionHTML: true,
      salePrice: true,
      saleStock: true,
      forRent: true,
      dailyPrice: true,
      availableIn: {
        orderBy: {
          rentalPoint: {
            label: 'asc'
          }
        },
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
      },
      subCategory: {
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
        }
      }
    }
  })

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден'
    })
  }

  const rentalPoints = product.availableIn
    .filter(item => item.isActive)
    .map(item => ({
      rentalPointId: item.rentalPointId,
      label: item.rentalPoint.label,
      stockQuantity: item.stockQuantity
    }))
  const salePoints = product.availableIn
    .filter(item => item.saleActive)
    .map(item => ({
      rentalPointId: item.rentalPointId,
      label: item.rentalPoint.label,
      stockQuantity: item.saleStock
    }))
  const rentStock = rentalPoints.reduce((total, point) => total + point.stockQuantity, 0)

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    SKU: product.SKU ?? '',
    photo: product.photo,
    photos: product.photos,
    descriptionHTML: product.descriptionHTML,
    salePrice: product.salePrice,
    saleStock: product.saleStock,
    isAvailable: product.saleStock > 0,
    forSale: product.forSale,
    forRent: product.forRent,
    dailyPrice: product.dailyPrice,
    rentStock,
    rentalPoints,
    salePoints,
    subCategory: product.subCategory
  }
})
