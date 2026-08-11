import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface CartStoreItem {
  uuid: string
  amount: number
}

interface CartDateRange {
  startDate: string | null
  endDate: string | null
}

function normalizeAmount(value: number | null | undefined) {
  if (!Number.isFinite(value) || value === undefined || value === null) {
    return 1
  }

  return Math.max(1, Math.floor(value))
}

function normalizeDateRange(value?: Partial<CartDateRange>): CartDateRange {
  return {
    startDate: value?.startDate ?? null,
    endDate: value?.endDate ?? null
  }
}

export const useCartStore = defineStore(
  'cart',
  () => {
    const items = ref<CartStoreItem[]>([])
    const startDate = ref<string | null>(null)
    const endDate = ref<string | null>(null)

    const itemCount = computed(() => {
      return items.value.length
    })

    const totalAmount = computed(() => {
      return items.value.reduce((total, item) => total + item.amount, 0)
    })

    function setDateRange(value: Partial<CartDateRange>) {
      const normalizedValue = normalizeDateRange(value)
      startDate.value = normalizedValue.startDate
      endDate.value = normalizedValue.endDate
    }

    function replaceItems(nextItems: CartStoreItem[]) {
      items.value = nextItems
        .filter(item => item.uuid.trim())
        .map(item => ({
          uuid: item.uuid.trim(),
          amount: normalizeAmount(item.amount)
        }))
    }

    function upsertItem(nextItem: CartStoreItem) {
      const uuid = nextItem.uuid.trim()

      if (!uuid) {
        return
      }

      const amount = normalizeAmount(nextItem.amount)
      const existingItem = items.value.find(item => item.uuid === uuid)

      if (existingItem) {
        existingItem.amount = amount
        return
      }

      items.value.push({
        uuid,
        amount
      })
    }

    function removeItem(uuid: string) {
      items.value = items.value.filter(item => item.uuid !== uuid)
    }

    function clearItems() {
      items.value = []
    }

    function clear() {
      clearItems()
      startDate.value = null
      endDate.value = null
    }

    return {
      items,
      startDate,
      endDate,
      itemCount,
      totalAmount,
      setDateRange,
      replaceItems,
      upsertItem,
      removeItem,
      clearItems,
      clear
    }
  },
  {
    persist: {
      key: 'cart',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['items', 'startDate', 'endDate']
    }
  }
)
