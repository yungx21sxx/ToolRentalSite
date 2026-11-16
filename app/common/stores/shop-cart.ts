import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface ShopCartItem {
  slug: string
  amount: number
}

function normalizeAmount(value: number | null | undefined) {
  if (!Number.isFinite(value) || value === undefined || value === null) {
    return 1
  }

  return Math.max(1, Math.floor(value))
}

export const useShopCartStore = defineStore(
  'shop-cart',
  () => {
    const items = ref<ShopCartItem[]>([])

    const itemCount = computed(() => items.value.length)

    function upsertItem(nextItem: ShopCartItem) {
      const slug = nextItem.slug.trim()

      if (!slug) {
        return
      }

      const amount = normalizeAmount(nextItem.amount)
      const existingItem = items.value.find(item => item.slug === slug)

      if (existingItem) {
        existingItem.amount = amount
        return
      }

      items.value.push({ slug, amount })
    }

    function removeItem(slug: string) {
      items.value = items.value.filter(item => item.slug !== slug)
    }

    function clear() {
      items.value = []
    }

    return {
      items,
      itemCount,
      upsertItem,
      removeItem,
      clear
    }
  },
  {
    persist: {
      key: 'shop-cart',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['items']
    }
  }
)
