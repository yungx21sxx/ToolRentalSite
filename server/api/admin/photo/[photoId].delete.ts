import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { prisma } from '~~/server/shared/prisma'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.resolve(path.dirname(__filename), '../../')

function resolveUploadDir() {
  if (process.env.NODE_ENV === 'development') {
    return './public/uploads'
  }

  return path.join(__dirname, '/uploads')
}

export default defineEventHandler(async (event) => {
  const photoId = getRouterParam(event, 'photoId')?.trim()

  if (!photoId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор фотографии.'
    })
  }

  const deletedPhoto = await prisma.photo.delete({
    where: {
      id: photoId
    }
  })

  const uploadDir = resolveUploadDir()
  const filePathFull = path.join(uploadDir, path.basename(deletedPhoto.urlFull))
  const filePathMin = path.join(uploadDir, path.basename(deletedPhoto.urlMin))

  for (const filePath of [filePathFull, filePathMin]) {
    if (fs.existsSync(filePath)) {
      fs.rmSync(filePath)
    }
  }

  const nextPhoto = await prisma.photo.findFirst({
    where: {
      productId: deletedPhoto.productId
    },
    orderBy: [
      {
        position: 'asc'
      },
      {
        id: 'asc'
      }
    ],
    select: {
      urlMin: true
    }
  })

  if (deletedPhoto.productId) {
    await prisma.product.update({
      where: {
        id: deletedPhoto.productId
      },
      data: {
        photo: nextPhoto?.urlMin ?? null
      }
    })
  }

  return deletedPhoto
})
