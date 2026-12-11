import type { AdminProductSalePoint } from '#shared/types/admin/response/product-search.response'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface AdminCartItem {
  productId: string
  name: string
  sku: string
  photoUrl: string | null
  dailyPrice: number
  deposit: number
  salePrice: number
  saleStock: number
  availableQuantity: number
  salePoints: AdminProductSalePoint[]
}

function toNumber(value: number) {
  return Number.isFinite(value) ? value : 0
}

function normalizeSalePoints(points: AdminProductSalePoint[]) {
  return points
    .filter(point => point.rentalPointId.trim())
    .map(point => ({
      rentalPointId: point.rentalPointId.trim(),
      label: point.label.trim() || point.rentalPointId.trim(),
      saleStock: toNumber(point.saleStock)
    }))
}

export const useAdminCartStore = defineStore(
  'admin-cart',
  () => {
    const items = ref<AdminCartItem[]>([])
    const count = computed(() => items.value.length)

    function has(productId: string) {
      return items.value.some(item => item.productId === productId)
    }

    function add(item: AdminCartItem) {
      const productId = item.productId.trim()

      if (!productId) {
        return
      }

      const nextItem: AdminCartItem = {
        productId,
        name: item.name.trim() || 'Без названия',
        sku: item.sku.trim(),
        photoUrl: item.photoUrl?.trim() || null,
        dailyPrice: toNumber(item.dailyPrice),
        deposit: toNumber(item.deposit),
        salePrice: toNumber(item.salePrice),
        saleStock: toNumber(item.saleStock),
        availableQuantity: toNumber(item.availableQuantity),
        salePoints: normalizeSalePoints(item.salePoints)
      }
      const existingIndex = items.value.findIndex(current => current.productId === productId)

      if (existingIndex === -1) {
        items.value.push(nextItem)
        return
      }

      items.value.splice(existingIndex, 1, nextItem)
    }

    function remove(productId: string) {
      items.value = items.value.filter(item => item.productId !== productId)
    }

    function clear() {
      items.value = []
    }

    return {
      items,
      count,
      has,
      add,
      remove,
      clear
    }
  },
  {
    persist: {
      key: 'admin-cart',
      pick: ['items'],
      storage: piniaPluginPersistedstate.localStorage()
    }
  }
)
