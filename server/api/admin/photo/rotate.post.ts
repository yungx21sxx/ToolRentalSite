import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

import { recordProductSnapshot } from '~~/server/modules/admin/product-snapshot/service'
import { prisma } from '~~/server/shared/prisma'

interface RotateDto {
  target: 'left' | 'right'
  photoId: string
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.resolve(path.dirname(__filename), '../../')

function resolveUploadDir() {
  if (process.env.NODE_ENV === 'development') {
    return './public/uploads'
  }

  return path.join(__dirname, '/uploads')
}

export default defineEventHandler(async (event) => {
  const { target, photoId } = await readBody<RotateDto>(event)
  const normalizedPhotoId = photoId?.trim()

  if (!normalizedPhotoId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указана фотография для поворота.'
    })
  }

  const photo = await prisma.photo.findUnique({
    where: {
      id: normalizedPhotoId
    },
    select: {
      id: true,
      urlFull: true,
      urlMin: true,
      rotation: true,
      productId: true
    }
  })

  if (!photo) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Фотография не найдена.'
    })
  }

  const uploadDir = resolveUploadDir()
  const filePathFull = path.join(uploadDir, path.basename(photo.urlFull))
  const filePathMin = path.join(uploadDir, path.basename(photo.urlMin))

  if (!fs.existsSync(filePathFull) || !fs.existsSync(filePathMin)) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Файл фотографии не найден.'
    })
  }

  const angleChange = target === 'left' ? -90 : 90
  const newRotation = (photo.rotation + angleChange + 360) % 360
  const tempFilePathFull = `${filePathFull}.tmp`
  const tempFilePathMin = `${filePathMin}.tmp`

  await sharp(filePathFull).rotate(angleChange).toFile(tempFilePathFull)
  await sharp(filePathMin).rotate(angleChange).toFile(tempFilePathMin)

  fs.renameSync(tempFilePathFull, filePathFull)
  fs.renameSync(tempFilePathMin, filePathMin)

  await prisma.photo.update({
    where: {
      id: normalizedPhotoId
    },
    data: {
      rotation: newRotation
    }
  })

  if (photo.productId) {
    await recordProductSnapshot({
      productId: photo.productId,
      actorId: event.context.user?.id ?? null,
      action: 'Update'
    })
  }

  return {
    id: photo.id,
    urlMin: photo.urlMin,
    urlFull: photo.urlFull,
    rotation: newRotation
  }
})
