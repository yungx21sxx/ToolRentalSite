import { prisma } from '../prisma.js'
import {
  catalogKey,
  loadExternalIdAliases,
  normalizeSku,
  saveExternalIdAliases
} from './catalog.js'

interface CatalogProduct {
  id: string
  name: string
  SKU: string | null
  InventoryNumber: string | null
  photo: string | null
  dailyPrice: number
  deposit: number
  createdAt: Date
  externalId: number | null
  _count: {
    bookingItems: number
    photos: number
  }
}

function pickKeeper(products: CatalogProduct[]) {
  return [...products].sort((left, right) => {
    const bookings = right._count.bookingItems - left._count.bookingItems
    if (bookings)
      return bookings

    const photos = Number(Boolean(right.photo || right._count.photos))
      - Number(Boolean(left.photo || left._count.photos))
    if (photos)
      return photos

    return left.createdAt.getTime() - right.createdAt.getTime()
  })[0]
}

async function mergeDuplicate(
  keeper: CatalogProduct,
  duplicate: CatalogProduct
) {
  await prisma.$transaction(async (tx) => {
    const bookingItems = await tx.bookingItem.findMany({
      where: { productId: duplicate.id }
    })

    for (const item of bookingItems) {
      const existing = await tx.bookingItem.findUnique({
        where: {
          bookingId_productId: {
            bookingId: item.bookingId,
            productId: keeper.id
          }
        }
      })

      if (existing) {
        await tx.bookingItem.update({
          where: {
            bookingId_productId: {
              bookingId: item.bookingId,
              productId: keeper.id
            }
          },
          data: { quantity: existing.quantity + item.quantity }
        })
        await tx.bookingItem.delete({
          where: {
            bookingId_productId: {
              bookingId: item.bookingId,
              productId: duplicate.id
            }
          }
        })
      } else {
        await tx.bookingItem.update({
          where: {
            bookingId_productId: {
              bookingId: item.bookingId,
              productId: duplicate.id
            }
          },
          data: { productId: keeper.id }
        })
      }
    }

    const points = await tx.productRentalPoint.findMany({
      where: { productId: duplicate.id }
    })

    for (const point of points) {
      await tx.productRentalPoint.delete({
        where: {
          productId_rentalPointId: {
            productId: duplicate.id,
            rentalPointId: point.rentalPointId
          }
        }
      })

      await tx.productRentalPoint.upsert({
        where: {
          productId_rentalPointId: {
            productId: keeper.id,
            rentalPointId: point.rentalPointId
          }
        },
        create: {
          productId: keeper.id,
          rentalPointId: point.rentalPointId,
          stockQuantity: point.stockQuantity,
          isActive: true
        },
        update: {
          stockQuantity: { increment: point.stockQuantity },
          isActive: true
        }
      })
    }

    if (!keeper.photo && duplicate.photo) {
      await tx.product.update({
        where: { id: keeper.id },
        data: { photo: duplicate.photo }
      })
      keeper.photo = duplicate.photo
    }

    if (keeper._count.photos === 0) {
      const moved = await tx.photo.updateMany({
        where: { productId: duplicate.id },
        data: { productId: keeper.id }
      })
      keeper._count.photos += moved.count
    }

    if (!keeper.InventoryNumber && duplicate.InventoryNumber) {
      await tx.product.update({
        where: { id: keeper.id },
        data: { InventoryNumber: duplicate.InventoryNumber }
      })
      keeper.InventoryNumber = duplicate.InventoryNumber
    }

    await tx.product.delete({ where: { id: duplicate.id } })
  })
}

async function collapseCatalogDuplicates() {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      SKU: true,
      InventoryNumber: true,
      photo: true,
      dailyPrice: true,
      deposit: true,
      createdAt: true,
      externalId: true,
      _count: {
        select: {
          bookingItems: true,
          photos: true
        }
      }
    }
  })

  const groups = new Map<string, CatalogProduct[]>()
  for (const product of products) {
    const key = catalogKey(product.name, product.SKU)
    const group = groups.get(key) ?? []
    group.push(product)
    groups.set(key, group)
  }

  const aliases = await loadExternalIdAliases()
  let groupsMerged = 0
  let removed = 0

  for (const group of groups.values()) {
    if (group.length < 2)
      continue

    const keeper = pickKeeper(group)
    const duplicates = group.filter(product => product.id !== keeper.id)
    const prices = new Set(group.map(product => `${product.dailyPrice}/${product.deposit}`))

    if (prices.size > 1) {
      console.warn(
        `Price differs, kept ${keeper.dailyPrice}/${keeper.deposit}: ${keeper.name} [${keeper.SKU ?? 'no sku'}]`
      )
    }

    for (const duplicate of duplicates) {
      if (duplicate.externalId != null)
        aliases.set(duplicate.externalId, keeper.id)
      await mergeDuplicate(keeper, duplicate)
      removed++
      console.log(`Merged ${duplicate.externalId ?? duplicate.id} into ${keeper.name}`)
    }

    groupsMerged++
  }

  await saveExternalIdAliases(aliases)

  const remaining = await prisma.product.findMany({
    select: { name: true, SKU: true }
  })
  const byName = new Map<string, Set<string>>()
  for (const product of remaining) {
    const name = product.name.trim().replace(/\s+/g, ' ').toLowerCase()
    const skus = byName.get(name) ?? new Set<string>()
    skus.add(normalizeSku(product.SKU) || 'no sku')
    byName.set(name, skus)
  }

  const differentModels = [...byName.entries()].filter(([, skus]) => skus.size > 1)

  console.log(`Done. groups=${groupsMerged}, removed=${removed}, aliases=${aliases.size}`)
  if (differentModels.length) {
    console.log('Same title, different models, left as separate cards:')
    for (const [name, skus] of differentModels) {
      console.log(`- ${name}: ${[...skus].join(', ')}`)
    }
  }
}

collapseCatalogDuplicates()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
