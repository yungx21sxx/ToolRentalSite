import type { MultiPartData } from 'h3'
import type { ResizeOptions } from 'sharp'
import type { PhotoUploadResponse } from '~~/shared/types/admin/product-crud'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'
import { prisma } from '~~/server/shared/prisma'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.resolve(path.dirname(__filename), '../../')

class PhotoService {
  createFileUrl() {
    const staticUrl = '/uploads/'
    const photoHash = randomUUID()
    const fileNameFull = `${photoHash}.webp`
    const fileNameMin = `${photoHash}-min.webp`
    let uploadDir = ''

    if (process.env.NODE_ENV === 'development') {
      uploadDir = './public/uploads'
    } else {
      uploadDir = path.join(__dirname, '/uploads')
    }
    return {
      urlMin: staticUrl + fileNameMin,
      urlFull: staticUrl + fileNameFull,
      filePathFull: `${uploadDir}/${fileNameFull}`,
      filePathMin: `${uploadDir}/${fileNameMin}`,
      uploadDir
    }
  }

  async writePhoto(
    file: MultiPartData,
    productId: string | null,
    position: number
  ): Promise<PhotoUploadResponse | null> {
    const { urlMin, urlFull, filePathFull, filePathMin, uploadDir } = this.createFileUrl()

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true, mode: 0o777 })
    }

    try {
      const filename = file.filename ?? 'image'
      const extension = filename.split('.').pop()?.toLowerCase()
      let fileBuffer: Buffer

      if (extension === 'heic') {
        const heicConvert = (await import('heic-convert')).default as (params: {
          buffer: Buffer
          format: 'JPEG'
        }) => Promise<Buffer>

        fileBuffer = await heicConvert({
          buffer: file.data,
          format: 'JPEG'
        })
      } else {
        fileBuffer = file.data
      }
      const image = sharp(fileBuffer)
      const { width, height } = await image.metadata()

      if (!width || !height) {
        return null
      }

      const isPortrait = height > width
      let resizeOptions: ResizeOptions | null

      if (isPortrait) {
        resizeOptions = height > 1080 ? { height: 1080, fit: 'inside' } : null
      } else {
        resizeOptions = width > 1920 ? { width: 1920, fit: 'inside' } : null
      }

      if (resizeOptions) {
        await image.resize(resizeOptions).webp({ quality: 85 }).toFile(filePathFull)
      } else {
        await image.webp({ quality: 85 }).toFile(filePathFull)
      }

      await sharp(fileBuffer)
        .resize({ height: 500 })
        .webp({ quality: 75 })
        .toFile(filePathMin)

      const photo = await prisma.photo.create({
        data: {
          urlFull,
          urlMin,
          rotation: 0,
          position,
          ...(productId
            ? {
                product: {
                  connect: {
                    id: productId
                  }
                }
              }
            : {})
        }
      })

      return {
        id: photo.id,
        urlMin,
        urlFull,
        rotation: photo.rotation,
        position: photo.position
      }
    } catch (error) {
      console.log(error)
      throw error
    }
  }
}

export default new PhotoService()
