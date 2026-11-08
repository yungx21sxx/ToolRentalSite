import type { ProductTableFetchDto } from '#shared/types/admin/dto/product-table-fetch.dto'
import type {
  AdminProductFilterCategoryOption,
  AdminProductFilterRentalPointOption,
  AdminProductTableResponse,
  AdminProductTableRowResponse
} from '#shared/types/admin/response/product-table.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'
import { BookingStatus } from '#shared/enums/bookings'

const revenueStatuses = new Set<BookingStatus>([
  BookingStatus.InProgress,
  BookingStatus.Closed,
  BookingStatus.Overdue
])

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

function normalizeSortBy(value: ProductTableFetchDto['filters']['sortBy']) {
  switch (value) {
    case 'createdAt-asc':
    case 'price-asc':
    case 'price-desc':
    case 'alphabet-asc':
    case 'alphabet-desc':
    case 'bookings-asc':
    case 'bookings-desc':
    case 'profit-asc':
    case 'profit-desc':
    case 'sale-price-asc':
    case 'sale-price-desc':
    case 'sale-stock-asc':
    case 'sale-stock-desc':
    case 'purchase-price-asc':
    case 'purchase-price-desc':
      return value
    case 'default':
    default:
      return 'default'
  }
}

function getRentalDays(startDate: Date, endDate: Date) {
  const diffInMs = endDate.getTime() - startDate.getTime()
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  return Math.max(1, diffInDays)
}

function normalizeSearchText(value: string | null | undefined) {
  return value?.trim().toLocaleLowerCase('ru-RU') ?? ''
}

function buildProductsWhere(dto: ProductTableFetchDto, includeSearch = true): Prisma.ProductWhereInput {
  const search = dto.search?.trim() || null
  const categoryUUID = dto.filters.categoryUUID?.trim() || null
  const subcategoryUUID = dto.filters.subcategoryUUID?.trim() || null
  const rentPointUUIDs = (dto.filters.rentPointUUIDs ?? [])
    .map(id => id.trim())
    .filter(Boolean)
  const filters: Prisma.ProductWhereInput[] = []

  if (subcategoryUUID) {
    filters.push({
      subCategoryId: subcategoryUUID
    })
  } else if (categoryUUID) {
    filters.push({
      subCategory: {
        categoryId: categoryUUID
      }
    })
  }

  if (rentPointUUIDs.length) {
    filters.push({
      availableIn: {
        some: {
          isActive: true,
          rentalPointId: {
            in: rentPointUUIDs
          }
        }
      }
    })
  }

  if (dto.filters.forRent && dto.filters.forSale) {
    filters.push({
      OR: [
        { forRent: true },
        { forSale: true }
      ]
    })
  } else if (dto.filters.forRent) {
    filters.push({ forRent: true })
  } else if (dto.filters.forSale) {
    filters.push({ forSale: true })
  }

  if (includeSearch && search) {
    filters.push({
      OR: [
        {
          SKU: {
            contains: search
          }
        },
        {
          name: {
            contains: search
          }
        }
      ]
    })
  }

  if (!filters.length) {
    return {}
  }

  return {
    AND: filters
  }
}

function compareStrings(left: string, right: string) {
  return left.localeCompare(right, 'ru')
}

function compareDates(left: Date, right: Date) {
  return left.getTime() - right.getTime()
}

function compareNumbers(left: number, right: number) {
  return left - right
}

function matchesProductSearch(product: { name: string, SKU: string | null }, search: string | null | undefined) {
  const normalizedSearch = normalizeSearchText(search)

  if (!normalizedSearch) {
    return true
  }

  return normalizeSearchText(product.name).includes(normalizedSearch)
    || normalizeSearchText(product.SKU ?? '').includes(normalizedSearch)
}

function chunkItems<T>(items: T[], size: number) {
  const chunks: T[][] = []

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }

  return chunks
}

function getOrderBy(sortBy: ProductTableFetchDto['filters']['sortBy']): Prisma.ProductOrderByWithRelationInput[] {
  switch (normalizeSortBy(sortBy)) {
    case 'createdAt-asc':
      return [{ createdAt: 'asc' }, { name: 'asc' }]
    case 'price-asc':
      return [{ dailyPrice: 'asc' }, { name: 'asc' }]
    case 'price-desc':
      return [{ dailyPrice: 'desc' }, { name: 'asc' }]
    case 'sale-price-asc':
      return [{ salePrice: 'asc' }, { name: 'asc' }]
    case 'sale-price-desc':
      return [{ salePrice: 'desc' }, { name: 'asc' }]
    case 'sale-stock-asc':
      return [{ saleStock: 'asc' }, { name: 'asc' }]
    case 'sale-stock-desc':
      return [{ saleStock: 'desc' }, { name: 'asc' }]
    case 'purchase-price-asc':
      return [{ purchasePrice: 'asc' }, { name: 'asc' }]
    case 'purchase-price-desc':
      return [{ purchasePrice: 'desc' }, { name: 'asc' }]
    case 'alphabet-asc':
      return [{ name: 'asc' }]
    case 'alphabet-desc':
      return [{ name: 'desc' }]
    case 'bookings-asc':
      return [{ bookingItems: { _count: 'asc' } }, { name: 'asc' }]
    case 'bookings-desc':
      return [{ bookingItems: { _count: 'desc' } }, { name: 'asc' }]
    case 'default':
    case 'profit-asc':
    case 'profit-desc':
    default:
      return [{ createdAt: 'desc' }, { name: 'asc' }]
  }
}

function sortProductsInMemory(
  products: Array<{ id: string, name: string, dailyPrice: number, salePrice: number, saleStock: number, purchasePrice: number, createdAt: Date }>,
  sortBy: ProductTableFetchDto['filters']['sortBy']
) {
  return [...products].sort((left, right) => {
    switch (normalizeSortBy(sortBy)) {
      case 'createdAt-asc':
        return compareDates(left.createdAt, right.createdAt)
          || compareStrings(left.name, right.name)
      case 'price-asc':
        return compareNumbers(left.dailyPrice, right.dailyPrice)
          || compareStrings(left.name, right.name)
      case 'price-desc':
        return compareNumbers(right.dailyPrice, left.dailyPrice)
          || compareStrings(left.name, right.name)
      case 'sale-price-asc':
        return compareNumbers(left.salePrice, right.salePrice)
          || compareStrings(left.name, right.name)
      case 'sale-price-desc':
        return compareNumbers(right.salePrice, left.salePrice)
          || compareStrings(left.name, right.name)
      case 'sale-stock-asc':
        return compareNumbers(left.saleStock, right.saleStock)
          || compareStrings(left.name, right.name)
      case 'sale-stock-desc':
        return compareNumbers(right.saleStock, left.saleStock)
          || compareStrings(left.name, right.name)
      case 'purchase-price-asc':
        return compareNumbers(left.purchasePrice, right.purchasePrice)
          || compareStrings(left.name, right.name)
      case 'purchase-price-desc':
        return compareNumbers(right.purchasePrice, left.purchasePrice)
          || compareStrings(left.name, right.name)
      case 'alphabet-asc':
        return compareStrings(left.name, right.name)
      case 'alphabet-desc':
        return compareStrings(right.name, left.name)
      case 'default':
      default:
        return compareDates(right.createdAt, left.createdAt)
          || compareStrings(left.name, right.name)
    }
  })
}

function mapProductRow(product: {
  id: string
  name: string
  SKU: string | null
  photo: string | null
  dailyPrice: number
  purchasePrice: number
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  createdAt: Date
  subCategory: {
    name: string
    category: {
      name: string
    }
  }
  availableIn: Array<{
    stockQuantity: number
    rentalPoint: {
      label: string
    }
  }>
  bookingItems: Array<{
    quantity: number
    booking: {
      status: BookingStatus | string
      startDate: Date
      endDate: Date
    }
  }>
}): AdminProductTableRowResponse {
  const availableQuantity = product.availableIn.reduce((total, item) => total + item.stockQuantity, 0)
  const profit = product.bookingItems.reduce((total, item) => {
    if (!revenueStatuses.has(item.booking.status as BookingStatus)) {
      return total
    }

    return total + (product.dailyPrice * getRentalDays(item.booking.startDate, item.booking.endDate) * item.quantity)
  }, 0)

  return {
    id: product.id,
    name: product.name,
    SKU: product.SKU ?? '',
    photo: product.photo,
    categoryName: product.subCategory.category.name,
    subcategoryName: product.subCategory.name,
    rentalPointLabels: product.availableIn.map(item => item.rentalPoint.label),
    dailyPrice: product.dailyPrice,
    purchasePrice: product.purchasePrice,
    forRent: product.forRent,
    forSale: product.forSale,
    salePrice: product.salePrice,
    saleStock: product.saleStock,
    availableQuantity,
    bookingsCount: product.bookingItems.length,
    profit,
    createdAt: product.createdAt.toISOString()
  }
}

function buildProductDetailsSelect() {
  return {
    id: true,
    name: true,
    SKU: true,
    photo: true,
    dailyPrice: true,
    purchasePrice: true,
    forRent: true,
    forSale: true,
    salePrice: true,
    saleStock: true,
    createdAt: true,
    subCategory: {
      select: {
        name: true,
        category: {
          select: {
            name: true
          }
        }
      }
    },
    availableIn: {
      where: {
        isActive: true
      },
      orderBy: {
        rentalPoint: {
          label: 'asc'
        }
      },
      select: {
        stockQuantity: true,
        rentalPoint: {
          select: {
            label: true
          }
        }
      }
    },
    bookingItems: {
      select: {
        quantity: true,
        booking: {
          select: {
            status: true,
            startDate: true,
            endDate: true
          }
        }
      }
    }
  } satisfies Prisma.ProductSelect
}

async function fetchDetailedRowsByIds(productIds: string[]) {
  if (!productIds.length) {
    return []
  }

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: productIds
      }
    },
    select: buildProductDetailsSelect()
  })

  const orderMap = new Map(productIds.map((id, index) => [id, index]))

  return products
    .map(product => mapProductRow(product))
    .sort((left, right) => {
      return (orderMap.get(left.id) ?? 0) - (orderMap.get(right.id) ?? 0)
    })
}

async function getMetricsByProductIds(productIds: string[], dailyPriceByProductId: Map<string, number>) {
  const metricsByProductId = new Map<string, { bookingsCount: number, profit: number }>()

  productIds.forEach((productId) => {
    metricsByProductId.set(productId, {
      bookingsCount: 0,
      profit: 0
    })
  })

  for (const chunk of chunkItems(productIds, 500)) {
    const bookingItems = await prisma.bookingItem.findMany({
      where: {
        productId: {
          in: chunk
        }
      },
      select: {
        productId: true,
        quantity: true,
        booking: {
          select: {
            status: true,
            startDate: true,
            endDate: true
          }
        }
      }
    })

    bookingItems.forEach((item) => {
      const current = metricsByProductId.get(item.productId)

      if (!current) {
        return
      }

      current.bookingsCount += 1

      if (revenueStatuses.has(item.booking.status as BookingStatus)) {
        current.profit += (dailyPriceByProductId.get(item.productId) ?? 0)
          * getRentalDays(item.booking.startDate, item.booking.endDate)
          * item.quantity
      }
    })
  }

  return metricsByProductId
}

async function getProductFilterOptions() {
  const [categories, rentalPoints] = await prisma.$transaction([
    prisma.category.findMany({
      orderBy: {
        name: 'asc'
      },
      select: {
        id: true,
        name: true,
        subCategories: {
          orderBy: {
            name: 'asc'
          },
          select: {
            id: true,
            name: true
          }
        }
      }
    }),
    prisma.rentalPoint.findMany({
      orderBy: {
        address: 'asc'
      },
      select: {
        id: true,
        address: true
      }
    })
  ])

  return {
    categories: categories.map<AdminProductFilterCategoryOption>(category => ({
      id: category.id,
      name: category.name,
      subcategories: category.subCategories.map(subcategory => ({
        id: subcategory.id,
        name: subcategory.name
      }))
    })),
    rentalPoints: rentalPoints.map<AdminProductFilterRentalPointOption>(point => ({
      id: point.id,
      label: point.address
    }))
  }
}

export async function getAdminProductsTable(dto: ProductTableFetchDto): Promise<AdminProductTableResponse> {
  const page = normalizePositiveInteger(dto.page, 1)
  const pageSize = normalizePositiveInteger(dto.pageSize, 20)
  const hasSearch = Boolean(dto.search?.trim())
  const where = buildProductsWhere(dto, !hasSearch)
  const sortBy = normalizeSortBy(dto.filters.sortBy)

  const filters = await getProductFilterOptions()

  let total = 0
  let pageCount = 1
  let safePage = page
  let paginatedRows: AdminProductTableRowResponse[] = []

  if (hasSearch) {
    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        SKU: true,
        dailyPrice: true,
        salePrice: true,
        saleStock: true,
        purchasePrice: true,
        createdAt: true
      }
    })

    const matchedProducts = products.filter(product => matchesProductSearch(product, dto.search))
    total = matchedProducts.length
    pageCount = Math.max(1, Math.ceil(total / pageSize))
    safePage = Math.min(page, pageCount)

    let sortedProductIds: string[] = []

    if (
      sortBy === 'profit-asc'
      || sortBy === 'profit-desc'
      || sortBy === 'bookings-asc'
      || sortBy === 'bookings-desc'
    ) {
      const dailyPriceByProductId = new Map(matchedProducts.map(product => [product.id, product.dailyPrice]))
      const metricsByProductId = await getMetricsByProductIds(
        matchedProducts.map(product => product.id),
        dailyPriceByProductId
      )

      sortedProductIds = [...matchedProducts]
        .sort((left, right) => {
          const leftMetrics = metricsByProductId.get(left.id) ?? { bookingsCount: 0, profit: 0 }
          const rightMetrics = metricsByProductId.get(right.id) ?? { bookingsCount: 0, profit: 0 }

          if (sortBy === 'profit-asc') {
            return compareNumbers(leftMetrics.profit, rightMetrics.profit)
              || compareStrings(left.name, right.name)
          }

          if (sortBy === 'profit-desc') {
            return compareNumbers(rightMetrics.profit, leftMetrics.profit)
              || compareStrings(left.name, right.name)
          }

          if (sortBy === 'bookings-asc') {
            return compareNumbers(leftMetrics.bookingsCount, rightMetrics.bookingsCount)
              || compareStrings(left.name, right.name)
          }

          return compareNumbers(rightMetrics.bookingsCount, leftMetrics.bookingsCount)
            || compareStrings(left.name, right.name)
        })
        .map(product => product.id)
    } else {
      sortedProductIds = sortProductsInMemory(matchedProducts, sortBy).map(product => product.id)
    }

    const pageProductIds = sortedProductIds.slice((safePage - 1) * pageSize, safePage * pageSize)
    paginatedRows = await fetchDetailedRowsByIds(pageProductIds)
  } else if (sortBy === 'profit-asc' || sortBy === 'profit-desc') {
    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        dailyPrice: true,
        salePrice: true,
        saleStock: true,
        purchasePrice: true,
        createdAt: true
      }
    })

    total = products.length
    pageCount = Math.max(1, Math.ceil(total / pageSize))
    safePage = Math.min(page, pageCount)

    const dailyPriceByProductId = new Map(products.map(product => [product.id, product.dailyPrice]))
    const metricsByProductId = await getMetricsByProductIds(
      products.map(product => product.id),
      dailyPriceByProductId
    )

    const sortedProductIds = [...products]
      .sort((left, right) => {
        const leftMetrics = metricsByProductId.get(left.id) ?? { bookingsCount: 0, profit: 0 }
        const rightMetrics = metricsByProductId.get(right.id) ?? { bookingsCount: 0, profit: 0 }

        if (sortBy === 'profit-asc') {
          return compareNumbers(leftMetrics.profit, rightMetrics.profit)
            || compareStrings(left.name, right.name)
        }

        return compareNumbers(rightMetrics.profit, leftMetrics.profit)
          || compareStrings(left.name, right.name)
      })
      .map(product => product.id)

    const pageProductIds = sortedProductIds.slice((safePage - 1) * pageSize, safePage * pageSize)
    paginatedRows = await fetchDetailedRowsByIds(pageProductIds)
  } else {
    total = await prisma.product.count({
      where
    })
    pageCount = Math.max(1, Math.ceil(total / pageSize))
    safePage = Math.min(page, pageCount)

    const orderedProducts = await prisma.product.findMany({
      where,
      orderBy: getOrderBy(sortBy),
      skip: (safePage - 1) * pageSize,
      take: pageSize,
      select: buildProductDetailsSelect()
    })

    paginatedRows = orderedProducts
      .map(product => mapProductRow(product))
  }

  return {
    items: paginatedRows,
    meta: {
      page: safePage,
      pageSize,
      total,
      pageCount
    },
    filters
  }
}
