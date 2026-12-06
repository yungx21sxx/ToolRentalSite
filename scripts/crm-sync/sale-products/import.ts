import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { prisma } from '../prisma.js'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const PRODUCTS_PATH = path.join(SRC_DIR, 'products.json')

const TRANSLIT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya'
}

interface SaleProductJson {
  externalId: number
  title: string
  sku: string | null
  description: string | null
  price: number
  buyPrice: number
  count: number
  subCategoryId: string
  rentalPointId: string | null
  createdAt: string
}

function toInt(value: number) {
  const number = Number(value)
  if (!Number.isFinite(number))
    return 0
  return Math.max(0, Math.round(number))
}

function slugify(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .split('')
    .map(char => TRANSLIT[char] ?? char)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug || 'tovar'
}

function toDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return null
  return date
}

async function importSaleProducts() {
  const products = JSON.parse(await fs.readFile(PRODUCTS_PATH, 'utf-8')) as SaleProductJson[]
  const existing = await prisma.product.findMany({
    where: { externalId: { in: products.map(product => product.externalId) } },
    select: { externalId: true }
  })
  const existingExternalIds = new Set(
    existing
      .map(product => product.externalId)
      .filter((id): id is number => id != null)
  )
  const slugs = new Set(
    (await prisma.product.findMany({
      where: { slug: { not: null } },
      select: { slug: true }
    })).map(product => product.slug).filter((slug): slug is string => Boolean(slug))
  )

  let created = 0
  let skipped = 0
  let withoutPoint = 0

  for (const product of products) {
    if (existingExternalIds.has(product.externalId)) {
      skipped++
      continue
    }

    let slug = slugify(product.title)
    if (slugs.has(slug))
      slug = `${slug}-${product.externalId}`
    slugs.add(slug)

    const count = toInt(product.count)
    const createdAt = toDate(product.createdAt)
    const salePrice = toInt(product.price)

    if (salePrice <= 0) {
      throw new Error(`Sale price is empty: ${product.externalId} ${product.title}`)
    }

    await prisma.product.create({
      data: {
        name: product.title,
        SKU: product.sku,
        descriptionHTML: product.description,
        purchasePrice: toInt(product.buyPrice),
        salePrice,
        saleStock: count,
        forSale: true,
        forRent: false,
        dailyPrice: 0,
        deposit: 0,
        slug,
        subCategoryId: product.subCategoryId,
        externalId: product.externalId,
        ...(createdAt ? { createdAt } : {}),
        ...(product.rentalPointId
          ? {
              availableIn: {
                create: {
                  rentalPointId: product.rentalPointId,
                  stockQuantity: 0,
                  isActive: false,
                  saleStock: count,
                  saleActive: true
                }
              }
            }
          : {})
      }
    })

    created++
    if (!product.rentalPointId)
      withoutPoint++
  }

  console.log(`Created ${created}, skipped ${skipped}, withoutPoint ${withoutPoint}`)
}

importSaleProducts()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
