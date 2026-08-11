import type { LocationQuery } from 'vue-router'
import type { ProductResponse } from '#shared/types/client/response/product.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiFetch } from '~/common/api/client'
import {
  buildProductBookingQueryFromRoute,
  buildProductRouteQueryFromBookingQuery,
  createDefaultProductBookingQuery,
  normalizeProductBookingQuery
} from '../utils/product-query'

export const useProductStore = defineStore('product', () => {
  const item = ref<ProductResponse | null>(null)
  const bookingQuery = ref(createDefaultProductBookingQuery())
  const currentId = ref<string | null>(null)
  const isLoading = ref(false)
  const isLoaded = ref(false)

  const isEmpty = computed(() => {
    return isLoaded.value && !item.value
  })

  function initBookingQueryFromRoute(query: LocationQuery) {
    bookingQuery.value = buildProductBookingQueryFromRoute(query)
  }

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

    isLoading.value = true

    try {
      item.value = await apiFetch<ProductResponse>(`/api/product/${productId}`, {
        query: buildProductRouteQueryFromBookingQuery(bookingQuery.value)
      })
      currentId.value = productId
      isLoaded.value = true
    } finally {
      isLoading.value = false
    }
  }

  function clear() {
    item.value = null
    bookingQuery.value = createDefaultProductBookingQuery()
    currentId.value = null
    isLoading.value = false
    isLoaded.value = false
  }

  return {
    item,
    bookingQuery,
    currentId,
    isLoading,
    isLoaded,
    isEmpty,
    initBookingQueryFromRoute,
    setBookingQuery,
    load,
    clear
  }
})
