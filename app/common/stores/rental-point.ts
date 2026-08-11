import type { RentalPointOption } from '#shared/config/rental-points'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { rentalPoints } from '#shared/config/rental-points'

export const useRentalPointStore = defineStore(
  'rentalPoint',
  () => {
    const selectedRentalPointId = ref<string | null>(null)
    const rentalPointOptions = computed<RentalPointOption[]>(() => {
      return rentalPoints.map(point => ({
        label: point.label,
        value: point.id
      }))
    })

    const selectedRentalPoint = computed(() => {
      return rentalPoints.find(point => point.id === selectedRentalPointId.value) ?? null
    })

    function setSelectedRentalPoint(id: string | null) {
      if (id === null) {
        selectedRentalPointId.value = null
        return
      }

      if (!rentalPoints.some(point => point.id === id)) {
        return
      }

      selectedRentalPointId.value = id
    }

    return {
      rentalPoints,
      rentalPointOptions,
      selectedRentalPointId,
      selectedRentalPoint,
      setSelectedRentalPoint
    }
  },
  {
    persist: {
      key: 'selected-rental-point',
      storage: piniaPluginPersistedstate.cookies({
        sameSite: 'lax',
        path: '/'
      }),
      pick: ['selectedRentalPointId']
    }
  }
)
