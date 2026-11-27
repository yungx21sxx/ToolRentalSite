import { recordProductSnapshot } from '~~/server/modules/admin/product-snapshot/service'
import { prisma } from '~~/server/shared/prisma'

export default defineEventHandler(async (event) => {
  const photoId = getRouterParam(event, 'photoId')?.trim()

  if (!photoId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор фотографии.'
    })
  }

  const photo = await prisma.photo.findUnique({
    where: {
      id: photoId
    }
  })

  if (!photo) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Фотография не найдена.'
    })
  }

  const productId = photo.productId

  await prisma.photo.update({
    where: {
      id: photoId
    },
    data: {
      productId: null
    }
  })

  if (!productId) {
    return photo
  }

  const nextPhoto = await prisma.photo.findFirst({
    where: {
      productId
    },
    orderBy: [
      { position: 'asc' },
      { id: 'asc' }
    ],
    select: {
      urlMin: true
    }
  })

  await prisma.product.update({
    where: {
      id: productId
    },
    data: {
      photo: nextPhoto?.urlMin ?? null
    }
  })

  await recordProductSnapshot({
    productId,
    actorId: event.context.user?.id ?? null,
    action: 'Update'
  })

  return photo
})
