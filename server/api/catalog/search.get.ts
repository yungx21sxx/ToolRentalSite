import type { SearchResponse } from '#shared/types/client/response/search.response'

import Fuse from 'fuse.js'

import { prisma } from '../../shared/prisma'

const PAGE_SIZE = 24

function normalizePositiveInteger(value: unknown, fallback: number) {
  const normalizedValue = Array.isArray(value) ? value[0] : value
  const parsedValue = Number(normalizedValue)

  if (!Number.isFinite(parsedValue)) {
    return fallback
  }

  return Math.max(1, Math.floor(parsedValue))
}

function normalizeSearchQuery(value: unknown) {
  const normalizedValue = Array.isArray(value) ? value[0] : value
  return String(normalizedValue ?? '').trim()
}

export default defineEventHandler(async (event): Promise<SearchResponse> => {
  const query = getQuery(event)
  const page = normalizePositiveInteger(query.page, 1)
  const searchQuery = normalizeSearchQuery(query.query ?? query.search)

  if (!searchQuery) {
    return {
      items: [],
      page,
      pageSize: PAGE_SIZE,
      total: 0,
      hasMore: false
    }
  }

  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      SKU: true,
      photo: true,
      dailyPrice: true,
      subCategory: {
        select: {
          category: {
            select: {
              name: true
            }
          }
        }
      }
    }
  })

  const fuse = new Fuse(products, {
    keys: ['name'],
    includeScore: true,
    threshold: 0.4,
    ignoreLocation: true,
    minMatchCharLength: 2
  })

  const searchResults = fuse.search(searchQuery)
  const total = searchResults.length
  const paginatedResults = searchResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return {
    items: paginatedResults.map(({ item }) => ({
      id: item.id,
      name: item.name,
      sku: item.SKU ?? '',
      categoryName: item.subCategory.category.name,
      photo: item.photo,
      dailyPrice: item.dailyPrice
    })),
    page,
    pageSize: PAGE_SIZE,
    total,
    hasMore: page * PAGE_SIZE < total
  }
})
