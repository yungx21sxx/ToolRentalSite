import type { SimilarProductsResponse } from '#shared/types/client/response/catalog.response'
import type { ProductResponse } from '#shared/types/client/response/product.response'
import type { ShopProductResponse, ShopSimilarProductsResponse } from '#shared/types/client/response/shop-product.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiFetch } from '~/common/api/client'
import { useSiteStore } from '~/common/stores/site'
import {
  buildProductRouteQueryFromBookingQuery,
  createDefaultProductBookingQuery,
  normalizeProductBookingQuery
} from '../utils/product-query'

function createEmptySimilarProducts(): SimilarProductsResponse {
  return {
    items: [],
    totalCount: 0
  }
}

export const useProductStore = defineStore('product', () => {
  const item = ref<ProductResponse | ShopProductResponse | null>(null)
  const bookingQuery = ref(createDefaultProductBookingQuery())
  const currentId = ref<string | null>(null)
  const isLoading = ref(false)
  const isLoaded = ref(false)
  const similarProducts = ref<SimilarProductsResponse | ShopSimilarProductsResponse>(createEmptySimilarProducts())
  const isSimilarProductsLoading = ref(false)

  const isEmpty = computed(() => {
    return isLoaded.value && !item.value
  })

  function setBookingQuery(nextQuery: Partial<typeof bookingQuery.value>) {
    bookingQuery.value = normalizeProductBookingQuery({
      ...bookingQuery.value,
      ...nextQuery
    })
  }

  async function load(productId: string) {
    if (!productId) {
      return
    }

    const mode = useSiteStore().mode
    isLoading.value = true

    try {
      item.value = mode === 'sale'
        ? await apiFetch<ShopProductResponse>(`/api/shop/product/${encodeURIComponent(productId)}`)
        : await apiFetch<ProductResponse>(`/api/product/${productId}`, {
            query: buildProductRouteQueryFromBookingQuery(bookingQuery.value)
          })
      currentId.value = productId
      isLoaded.value = true
    } finally {
      isLoading.value = false
    }
  }

  async function loadSimilar() {
    if (!item.value) {
      similarProducts.value = createEmptySimilarProducts()
      return
    }

    const mode = useSiteStore().mode
    isSimilarProductsLoading.value = true
    similarProducts.value = createEmptySimilarProducts()

    try {
      similarProducts.value = mode === 'sale'
        ? await apiFetch<ShopSimilarProductsResponse>('/api/shop/product/similar', {
            query: {
              productId: item.value.id
            }
          })
        : await apiFetch<SimilarProductsResponse>('/api/product/similar', {
            query: {
              productId: item.value.id,
              orderType: bookingQuery.value.orderType ?? undefined,
              startDate: bookingQuery.value.startDate ?? undefined,
              endDate: bookingQuery.value.endDate ?? undefined,
              rentalPointId: bookingQuery.value.orderType === 'self-pickup'
                ? bookingQuery.value.rentalPointId ?? undefined
                : undefined
            }
          })
    } catch {
      similarProducts.value = createEmptySimilarProducts()
    } finally {
      isSimilarProductsLoading.value = false
    }
  }

  function clear() {
    item.value = null
    bookingQuery.value = createDefaultProductBookingQuery()
    currentId.value = null
    isLoading.value = false
    isLoaded.value = false
    similarProducts.value = createEmptySimilarProducts()
    isSimilarProductsLoading.value = false
  }

  return {
    item,
    bookingQuery,
    currentId,
    isLoading,
    isLoaded,
    isEmpty,
    similarProducts,
    isSimilarProductsLoading,
    setBookingQuery,
    load,
    loadSimilar,
    clear
  }
})
