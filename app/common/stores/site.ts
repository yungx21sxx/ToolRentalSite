import type {
  CatalogInitCategoryResponse,
  RentalPoint,
  RentalPointOption,
  SiteInitResponse
} from '#shared/types/client/response/categories-init.response'
import type { DeliverySettings } from '#shared/types/delivery-settings'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { navigateTo, useRouter } from '#app'
import { apiFetch } from '../api/client'

const defaultDeliverySettings: DeliverySettings = {
  freeDistanceKm: 5,
  pricePerKm: 50,
  maxDistanceKm: 30
}

export type SiteMode = 'rent' | 'sale'

const modeRedirectExceptions = [
  '/contacts',
  '/privacy-policy',
  '/terms-of-service',
  '/rental-rules',
  '/rental-terms',
  '/shop/purchase-rules',
  '/admin'
]

export function isModeRedirectException(path: string) {
  return modeRedirectExceptions.some(item => path === item || path.startsWith(`${item}/`))
}

export const useSiteStore = defineStore(
  'site',
  () => {
    const categories = ref<CatalogInitCategoryResponse[]>([])
    const rentalPoints = ref<RentalPoint[]>([])
    const deliverySettings = ref<DeliverySettings>({ ...defaultDeliverySettings })
    const selectedRentalPointId = ref<string | null>(null)
    const mode = ref<SiteMode>('rent')
    const isLoading = ref(false)
    const isLoaded = ref(false)

    const subCategories = computed(() => {
      return categories.value.flatMap(category => category.subCategories)
    })

    const rentCategories = computed(() => {
      return categories.value.filter(category => category.productCount.rent > 0)
    })

    const saleCategories = computed(() => {
      return categories.value.filter(category => category.productCount.sale > 0)
    })

    const rentalPointOptions = computed<RentalPointOption[]>(() => {
      return rentalPoints.value.map(point => ({
        label: point.label,
        value: point.id
      }))
    })

    const selectedRentalPoint = computed(() => {
      return rentalPoints.value.find(point => point.id === selectedRentalPointId.value) ?? null
    })

    async function load(force = false) {
      if (isLoading.value) {
        return
      }

      if (isLoaded.value && !force) {
        return
      }

      isLoading.value = true

      try {
        const response = await apiFetch<SiteInitResponse>('/api/init')
        categories.value = response.categories
        rentalPoints.value = response.rentalPoints
        deliverySettings.value = response.deliverySettings

        if (!response.rentalPoints.some(point => point.id === selectedRentalPointId.value)) {
          selectedRentalPointId.value = response.rentalPoints[0]?.id ?? null
        }

        isLoaded.value = true
      } finally {
        isLoading.value = false
      }
    }

    function setDeliverySettings(value: DeliverySettings) {
      deliverySettings.value = {
        freeDistanceKm: value.freeDistanceKm,
        pricePerKm: value.pricePerKm,
        maxDistanceKm: value.maxDistanceKm
      }
    }

    function setSelectedRentalPoint(id: string | null) {
      const normalizedId = id?.trim() || rentalPoints.value[0]?.id || null

      if (!normalizedId || !rentalPoints.value.some(point => point.id === normalizedId)) {
        return
      }

      selectedRentalPointId.value = normalizedId
    }

    async function setMode(next: SiteMode) {
      mode.value = next

      const current = useRouter().currentRoute.value.fullPath
      const splitAt = current.search(/[?#]/)
      const path = splitAt === -1 ? current : current.slice(0, splitAt)
      const suffix = splitAt === -1 ? '' : current.slice(splitAt)

      if (isModeRedirectException(path)) {
        return
      }

      const nextPath = next === 'sale'
        ? (path === '/shop' || path.startsWith('/shop/') ? path : path === '/' ? '/shop' : `/shop${path}`)
        : (path === '/shop' ? '/' : path.startsWith('/shop/') ? path.slice('/shop'.length) : path)

      if (nextPath === path) {
        return
      }

      await navigateTo(`${nextPath}${suffix}`)
    }

    watch(mode, (value) => {
      if (value !== 'rent' && value !== 'sale') {
        mode.value = 'rent'
      }
    }, { immediate: true })

    watch(selectedRentalPointId, (value) => {
      if (!value || !rentalPoints.value.some(point => point.id === value)) {
        selectedRentalPointId.value = rentalPoints.value[0]?.id ?? null
      }
    }, { immediate: true })

    return {
      categories,
      rentCategories,
      saleCategories,
      subCategories,
      rentalPoints,
      rentalPointOptions,
      deliverySettings,
      selectedRentalPointId,
      selectedRentalPoint,
      mode,
      isLoading,
      isLoaded,
      load,
      setDeliverySettings,
      setSelectedRentalPoint,
      setMode
    }
  },
  {
    persist: {
      key: 'site',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['mode', 'selectedRentalPointId']
    }
  }
)
