import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { fetchInventoryItem, fetchInventoryPage } from '../api.js'
import { prisma } from '../prisma.js'
import { rentalPointsCompare } from '../consts.js'
import {
  catalogKey,
  loadExternalIdAliases,
  normalizeSku,
  saveExternalIdAliases
} from '../remove-duplicate/catalog.js'

const rentalPointIdByExternalId = new Map(
  rentalPointsCompare.map(point => [point.externalId, point.ourId])
)

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const ASSIGNMENTS_PATH = path.join(SRC_DIR, 'assignments.json')
const PENDING_PATH = path.join(SRC_DIR, 'pending.json')
const SUBCATEGORIES_PATH = path.join(SRC_DIR, 'subcategories.json')

interface InventoryListItem {
  title: string
  id: number
}

interface PendingProduct {
  key: string
  name: string
  sku: string | null
  count: number
}

function toInt(value: unknown) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.round(number)
}

function toDate(value: string | undefined | null) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date
}

async function loadInventoryList() {
  const items: InventoryListItem[] = []
  let page = 1
  let lastPage = 1

  while (page <= lastPage) {
    const response = await fetchInventoryPage({
      page,
      per_page: 100,
      with_totals: 1
    })
    lastPage = Math.max(1, response.meta.last_page || 1)
    console.log(`Fetched inventory page ${page}/${lastPage}`)

    for (const item of response.data) {
      if (item.is_group || !item.id) continue
      items.push({
        title: item.title,
        id: item.id
      })
    }

    page++
  }

  return items
}

async function loadRentalPointIds() {
  const rentalPoints = await prisma.rentalPoint.findMany({
    where: { id: { in: rentalPointsCompare.map(point => point.ourId) } },
    select: { id: true }
  })
  const rentalPointIds = new Set(rentalPoints.map(point => point.id))

  const missing = rentalPointsCompare
    .filter(point => !rentalPointIds.has(point.ourId))
    .map(point => `${point.ourId} (external ${point.externalId})`)

  if (missing.length) {
    throw new Error(`Rental points not found: ${missing.join(', ')}`)
  }

  return rentalPointIds
}

async function loadCatalogProducts() {
  const products = await prisma.product.findMany({
    select: { id: true, name: true, SKU: true, externalId: true }
  })

  const productIdByCatalogKey = new Map<string, string>()
  const productIdByExternalId = new Map<number, string>()

  for (const product of products) {
    const key = catalogKey(product.name, product.SKU)
    if (!productIdByCatalogKey.has(key)) productIdByCatalogKey.set(key, product.id)
    if (product.externalId != null) productIdByExternalId.set(product.externalId, product.id)
  }

  return { productIdByCatalogKey, productIdByExternalId }
}

function stockKey(productId: string, rentalPointId: string) {
  return `${productId}:${rentalPointId}`
}

function rememberProduct(
  productId: string,
  name: string,
  sku: string | null,
  externalId: number,
  productIdByCatalogKey: Map<string, string>,
  productIdByExternalId: Map<number, string>,
  aliases: Map<number, string>
) {
  productIdByCatalogKey.set(catalogKey(name, sku), productId)
  if (!productIdByExternalId.has(externalId)) productIdByExternalId.set(externalId, productId)
  aliases.set(externalId, productId)
}

function addStock(
  productId: string,
  rentalPointId: string,
  stockByProductPoint: Map<string, number>,
  seenPointsByProduct: Map<string, Set<string>>
) {
  const key = stockKey(productId, rentalPointId)
  stockByProductPoint.set(key, (stockByProductPoint.get(key) ?? 0) + 1)

  const points = seenPointsByProduct.get(productId) ?? new Set<string>()
  points.add(rentalPointId)
  seenPointsByProduct.set(productId, points)
}

async function applyStock(
  stockByProductPoint: Map<string, number>,
  seenPointsByProduct: Map<string, Set<string>>,
  rentalPointIds: Set<string>
) {
  for (const [key, stockQuantity] of stockByProductPoint) {
    const separator = key.indexOf(':')
    const productId = key.slice(0, separator)
    const rentalPointId = key.slice(separator + 1)

    await prisma.productRentalPoint.upsert({
      where: {
        productId_rentalPointId: {
          productId,
          rentalPointId
        }
      },
      create: {
        productId,
        rentalPointId,
        stockQuantity,
        isActive: true
      },
      update: {
        stockQuantity,
        isActive: true
      }
    })
  }

  for (const [productId, seenPoints] of seenPointsByProduct) {
    for (const rentalPointId of rentalPointIds) {
      if (seenPoints.has(rentalPointId)) continue

      await prisma.productRentalPoint.updateMany({
        where: { productId, rentalPointId },
        data: { stockQuantity: 0 }
      })
    }
  }
}

async function loadAssignments() {
  try {
    const raw = await fs.readFile(ASSIGNMENTS_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Record<string, string>
    return new Map(Object.entries(parsed))
  } catch {
    return new Map<string, string>()
  }
}

function rememberPending(
  pendingByKey: Map<string, PendingProduct>,
  name: string,
  sku: string | null
) {
  const key = catalogKey(name, sku)
  const current = pendingByKey.get(key)
  if (current) {
    current.count++
    return
  }

  pendingByKey.set(key, { key, name, sku, count: 1 })
}

async function savePending(pendingByKey: Map<string, PendingProduct>) {
  const pending = [...pendingByKey.values()].sort((left, right) => left.name.localeCompare(right.name, 'ru'))
  await fs.writeFile(PENDING_PATH, `${JSON.stringify(pending, null, 2)}\n`)
  return pending.length
}

async function importProducts() {
  const rentalPointIds = await loadRentalPointIds()
  const { productIdByCatalogKey, productIdByExternalId } = await loadCatalogProducts()
  const aliases = await loadExternalIdAliases()
  const stockByProductPoint = new Map<string, number>()
  const seenPointsByProduct = new Map<string, Set<string>>()

  for (const [externalId, productId] of aliases) {
    if (!productIdByExternalId.has(externalId)) productIdByExternalId.set(externalId, productId)
  }

  const subcategories = await prisma.subCategory.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true }
  })
  const subcategoryIdByName = new Map(
    subcategories.map(item => [item.name.trim().toLowerCase(), item.id])
  )
  await fs.writeFile(SUBCATEGORIES_PATH, `${JSON.stringify(subcategories, null, 2)}\n`)

  const assignments = await loadAssignments()
  const pendingByKey = new Map<string, PendingProduct>()

  const items = await loadInventoryList()
  let created = 0
  let updated = 0
  let skipped = 0
  let failed = 0

  console.log(`Syncing ${items.length} items`)

  for (const item of items) {
      try {
        const response = await fetchInventoryItem(item.id)
        const product = response.data
        const externalPointId = product.point?.id
        const rentalPointId = externalPointId == null
          ? undefined
          : rentalPointIdByExternalId.get(externalPointId)

        if (!rentalPointId || !rentalPointIds.has(rentalPointId)) {
          console.warn(`Skip ${item.id}: rental point not mapped (${externalPointId})`)
          skipped++
          continue
        }

        const name = product.title || item.title
        const sku = normalizeSku(product.article_number) ? product.article_number.trim() : null
        const key = catalogKey(name, sku)
        const assignedName = assignments.get(key)?.trim()
        const subcategoryId = assignedName
          ? subcategoryIdByName.get(assignedName.toLowerCase()) ?? null
          : null
        const existingProductId = productIdByExternalId.get(product.id)
          ?? aliases.get(product.id)
          ?? productIdByCatalogKey.get(key)

        const dailyPrice = toInt(product.prices[0]?.values[0]?.value)
        const photos = (product.media ?? [])
          .filter(media => media.sizes?.md && media.sizes?.xl)
          .map((media, index) => ({
            urlMin: media.sizes.md,
            urlFull: media.sizes.xl,
            position: media.order_id ?? index
          }))
        const createdAt = toDate(product.created_at)
        const fields = {
          name,
          SKU: sku,
          InventoryNumber: product.rent_number,
          descriptionHTML: typeof product.description === 'string' ? product.description : null,
          deposit: toInt(product.cash_deposit),
          dailyPrice,
          purchasePrice: toInt(product.buy_price),
          photo: product.avatar || null
        }

        if (existingProductId) {
          const current = await prisma.product.findUnique({
            where: { id: existingProductId },
            select: { externalId: true, createdAt: true }
          })

          if (!current) {
            console.warn(`Skip ${item.id}: local product missing (${existingProductId})`)
            skipped++
            continue
          }

          const externalIdTaken = productIdByExternalId.get(product.id)
          const externalId = current.externalId == null && (!externalIdTaken || externalIdTaken === existingProductId)
            ? product.id
            : undefined

          await prisma.product.update({
            where: { id: existingProductId },
            data: {
              ...fields,
              ...(createdAt && createdAt < current.createdAt ? { createdAt } : {}),
              ...(externalId != null ? { externalId } : {})
            }
          })

          if (photos.length) {
            await prisma.photo.deleteMany({ where: { productId: existingProductId } })
            await prisma.photo.createMany({
              data: photos.map(photo => ({
                ...photo,
                productId: existingProductId
              }))
            })
          }

          addStock(existingProductId, rentalPointId, stockByProductPoint, seenPointsByProduct)
          rememberProduct(
            existingProductId,
            name,
            sku,
            product.id,
            productIdByCatalogKey,
            productIdByExternalId,
            aliases
          )
          updated++
          console.log(`Updated ${item.id}: ${name}`)
          continue
        }

        if (!subcategoryId) {
          if (assignedName) {
            console.warn(`Skip ${item.id}: subcategory not found (${assignedName})`)
          }
          rememberPending(pendingByKey, name, sku)
          skipped++
          continue
        }

        const createdProduct = await prisma.product.create({
          data: {
            ...fields,
            ...(createdAt ? { createdAt } : {}),
            subCategoryId: subcategoryId,
            externalId: product.id,
            photos: {
              create: photos
            }
          }
        })

        addStock(createdProduct.id, rentalPointId, stockByProductPoint, seenPointsByProduct)
        rememberProduct(
          createdProduct.id,
          name,
          sku,
          product.id,
          productIdByCatalogKey,
          productIdByExternalId,
          aliases
        )
        created++
        console.log(`Created ${item.id}: ${name}`)
      } catch (error) {
        failed++
        console.error(`Failed ${item.id}: ${item.title}`)
        console.error(error)
    }
  }

  await applyStock(stockByProductPoint, seenPointsByProduct, rentalPointIds)
  await saveExternalIdAliases(aliases)
  const pending = await savePending(pendingByKey)
  console.log(`Done. created=${created}, updated=${updated}, skipped=${skipped}, failed=${failed}, pending=${pending}`)
  if (pending) console.log(`Assign subcategories in ${ASSIGNMENTS_PATH}. Unassigned list: ${PENDING_PATH}`)
}

importProducts()
  .catch(error => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
