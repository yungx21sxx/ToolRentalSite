import type { SearchMode, SearchQueryDto } from '#shared/types/client/dto/search.dto'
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

function normalizeMode(value: unknown): SearchMode {
  const normalizedValue = Array.isArray(value) ? value[0] : value
  return normalizedValue === 'sale' ? 'sale' : 'rent'
}

export default defineEventHandler(async (event): Promise<SearchResponse> => {
  const query = getQuery(event)
  const dto: SearchQueryDto = {
    query: normalizeSearchQuery(query.query ?? query.search),
    page: normalizePositiveInteger(query.page, 1),
    mode: normalizeMode(query.mode)
  }

  if (!dto.query) {
    return {
      items: [],
      page: dto.page ?? 1,
      pageSize: PAGE_SIZE,
      total: 0,
      hasMore: false
    }
  }

  const products = await prisma.product.findMany({
    where: dto.mode === 'sale' ? { forSale: true } : { forRent: true },
    select: {
      id: true,
      name: true,
      SKU: true,
      photo: true,
      dailyPrice: true,
      salePrice: true,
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

  const searchResults = fuse.search(dto.query)
  const total = searchResults.length
  const currentPage = dto.page ?? 1
  const paginatedResults = searchResults.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return {
    items: paginatedResults.map(({ item }) => ({
      id: item.id,
      name: item.name,
      sku: item.SKU ?? '',
      categoryName: item.subCategory.category.name,
      photo: item.photo,
      dailyPrice: dto.mode === 'sale' ? item.salePrice : item.dailyPrice
    })),
    page: currentPage,
    pageSize: PAGE_SIZE,
    total,
    hasMore: currentPage * PAGE_SIZE < total
  }
})
