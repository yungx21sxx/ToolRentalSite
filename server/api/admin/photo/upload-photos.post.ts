import type { H3Event, MultiPartData } from 'h3'
import type { PhotoUploadResponse } from '#shared/types/admin/product-crud'

import photoService from '~~/server/modules/admin/booking-crud/photo.service'
import { recordProductSnapshot } from '~~/server/modules/admin/product-snapshot/service'
import { prisma } from '~~/server/shared/prisma'

export default defineEventHandler(async (event: H3Event): Promise<PhotoUploadResponse[]> => {
  const files = await readMultipartFormData(event)
  const query = getQuery(event)
  const productId = query.productId
  const startPositionValue = query.startPosition
  const normalizedProductId = typeof productId === 'string' ? productId.trim() : ''
  const startPosition = typeof startPositionValue === 'string'
    ? Number.parseInt(startPositionValue, 10)
    : 0

  if (!Number.isFinite(startPosition) || startPosition < 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректная стартовая позиция фотографии.'
    })
  }

  if (!files?.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Загрузите хотя бы одну фотографию.'
    })
  }

  if (normalizedProductId) {
    const product = await prisma.product.findUnique({
      where: {
        id: normalizedProductId
      },
      select: {
        id: true
      }
    })

    if (!product) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Товар не найден.'
      })
    }
  }

  const uploadedImages: PhotoUploadResponse[] = []

  for (const [index, file] of (files as MultiPartData[]).entries()) {
    if (!file.type) {
      continue
    }

    const [type] = file.type.split('/')

    if (type !== 'image') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Загружать можно только изображения.'
      })
    }

    const photo = await photoService.writePhoto(
      file,
      normalizedProductId || null,
      startPosition + index
    )

    if (photo) {
      uploadedImages.push(photo)
    }
  }

  if (normalizedProductId && uploadedImages.length) {
    await recordProductSnapshot({
      productId: normalizedProductId,
      actorId: event.context.user?.id ?? null,
      action: 'Update'
    })
  }

  return uploadedImages
})
