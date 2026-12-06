import { fetchProductPage } from '../api.js'
import { prisma } from '../prisma.js'

const PRELOADER = 'https://media.rentinhand.ru/prod/public/preloader.png'

function isReal(url: string | undefined | null) {
  if (!url?.trim())
    return false
  return url.trim() !== PRELOADER
}

async function importPhotos() {
  const products = []
  let page = 1
  let lastPage = 1

  while (page <= lastPage) {
    const response = await fetchProductPage({ page, per_page: 100 })
    lastPage = Math.max(1, response.meta.last_page || 1)
    products.push(...response.data)
    page++
  }

  const localProducts = await prisma.product.findMany({
    where: { externalId: { in: products.map(product => product.id) } },
    select: { id: true, externalId: true }
  })
  const localIdByExternalId = new Map(
    localProducts
      .filter((product): product is { id: string, externalId: number } => product.externalId != null)
      .map(product => [product.externalId, product.id])
  )

  let updated = 0
  let skipped = 0

  for (const product of products) {
    const photos = (product.media ?? [])
      .filter(media => isReal(media.sizes?.md) && isReal(media.sizes?.xl))
      .map((media, index) => ({
        urlMin: media.sizes.md,
        urlFull: media.sizes.xl,
        position: media.order_id ?? index
      }))
    const avatar = isReal(product.avatar) ? product.avatar : null

    if (!avatar && !photos.length) {
      skipped++
      continue
    }

    const productId = localIdByExternalId.get(product.id)
    if (!productId) {
      console.warn(`Skip ${product.id}: local product missing`)
      skipped++
      continue
    }

    await prisma.product.update({
      where: { id: productId },
      data: { photo: avatar }
    })

    if (photos.length) {
      await prisma.photo.deleteMany({ where: { productId } })
      await prisma.photo.createMany({
        data: photos.map(photo => ({
          ...photo,
          productId
        }))
      })
    }

    updated++
    console.log(`Photos ${product.id}: ${product.title}`)
  }

  console.log(`Updated ${updated}, skipped ${skipped}`)
}

importPhotos()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
