import type {
  ProductSnapshotActionName,
  ProductSnapshotItem,
  ProductSnapshotsResponse
} from '#shared/types/admin/response/product-snapshots.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { buildSnapshotDiff } from '#server/modules/admin/product-snapshot/diff'
import { prisma } from '#server/shared/prisma'

function normalizePage(page: number) {
  if (!Number.isFinite(page) || page < 1) {
    return 1
  }

  return Math.floor(page)
}

function normalizePageSize(pageSize: number) {
  if (!Number.isFinite(pageSize) || pageSize < 1) {
    return 10
  }

  return Math.min(50, Math.floor(pageSize))
}

const snapshotListSelect = {
  id: true,
  createdAt: true,
  action: true,
  actorId: true,
  actorName: true,
  name: true,
  SKU: true,
  InventoryNumber: true,
  subCategoryId: true,
  subCategoryLabel: true,
  descriptionHTML: true,
  deposit: true,
  dailyPrice: true,
  purchasePrice: true,
  forRent: true,
  forSale: true,
  salePrice: true,
  saleStock: true,
  slug: true,
  photo: true,
  mock: true,
  externalId: true,
  availableIn: {
    select: {
      rentalPointId: true,
      stockQuantity: true,
      isActive: true,
      saleStock: true,
      saleActive: true
    }
  },
  photos: {
    orderBy: [
      { position: 'asc' as const },
      { photoId: 'asc' as const }
    ],
    select: {
      photoId: true,
      urlMin: true,
      urlFull: true,
      rotation: true,
      position: true
    }
  }
} satisfies Prisma.ProductSnapshotSelect

type SnapshotListRow = Prisma.ProductSnapshotGetPayload<{ select: typeof snapshotListSelect }>

function toDiffState(row: SnapshotListRow) {
  return {
    action: row.action as ProductSnapshotActionName,
    name: row.name,
    SKU: row.SKU,
    InventoryNumber: row.InventoryNumber,
    subCategoryId: row.subCategoryId,
    subCategoryLabel: row.subCategoryLabel,
    descriptionHTML: row.descriptionHTML,
    deposit: row.deposit,
    dailyPrice: row.dailyPrice,
    purchasePrice: row.purchasePrice,
    forRent: row.forRent,
    forSale: row.forSale,
    salePrice: row.salePrice,
    saleStock: row.saleStock,
    slug: row.slug,
    availableIn: row.availableIn,
    photos: row.photos
  }
}

function toSnapshotItem(
  row: SnapshotListRow,
  diff: { changes: ProductSnapshotItem['changes'], summary: string },
  livingPhotoIds: Set<string>
): ProductSnapshotItem {
  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    action: row.action as ProductSnapshotActionName,
    actorId: row.actorId,
    actorName: row.actorName,
    summary: diff.summary,
    changes: diff.changes,
    name: row.name,
    SKU: row.SKU,
    InventoryNumber: row.InventoryNumber,
    subCategoryId: row.subCategoryId,
    descriptionHTML: row.descriptionHTML,
    deposit: row.deposit,
    dailyPrice: row.dailyPrice,
    purchasePrice: row.purchasePrice,
    forRent: row.forRent,
    forSale: row.forSale,
    salePrice: row.salePrice,
    saleStock: row.saleStock,
    slug: row.slug,
    photo: row.photo,
    mock: row.mock,
    externalId: row.externalId,
    availableIn: row.availableIn,
    photos: row.photos.map(photo => ({
      photoId: photo.photoId,
      urlMin: photo.urlMin,
      urlFull: photo.urlFull,
      rotation: photo.rotation,
      position: photo.position,
      alive: livingPhotoIds.has(photo.photoId)
    }))
  }
}

export async function listProductSnapshots(
  productId: string,
  query: { page?: number, pageSize?: number }
): Promise<ProductSnapshotsResponse> {
  const pageSize = normalizePageSize(query.pageSize ?? 10)
  let page = normalizePage(query.page ?? 1)
  const where = { productId }
  const total = await prisma.productSnapshot.count({ where })
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  page = Math.min(page, pageCount)

  const rows = await prisma.productSnapshot.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize + 1,
    select: snapshotListSelect
  })
  const pageRows = rows.slice(0, pageSize)
  const subCategoryIds = [...new Set(rows.map(row => row.subCategoryId))]
  const photoIds = [...new Set(pageRows.flatMap(row => row.photos.map(photo => photo.photoId)))]
  const [subCategories, livingPhotos] = await Promise.all([
    subCategoryIds.length
      ? prisma.subCategory.findMany({
          where: { id: { in: subCategoryIds } },
          select: {
            id: true,
            name: true,
            category: { select: { name: true } }
          }
        })
      : [],
    photoIds.length
      ? prisma.photo.findMany({
          where: { id: { in: photoIds } },
          select: { id: true }
        })
      : []
  ])
  const subCategoryLabels = new Map(subCategories.map(item => [item.id, `${item.category.name} / ${item.name}`]))
  const livingPhotoIds = new Set(livingPhotos.map(photo => photo.id))

  return {
    items: pageRows.map((row, index) => {
      const previous = rows[index + 1] ?? null
      const diff = buildSnapshotDiff(
        toDiffState(row),
        previous ? toDiffState(previous) : null,
        subCategoryLabels
      )

      return toSnapshotItem(row, diff, livingPhotoIds)
    }),
    meta: { page, pageSize, total, pageCount }
  }
}
