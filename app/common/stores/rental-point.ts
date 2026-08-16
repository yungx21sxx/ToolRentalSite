import type { RentalPointOption } from '#shared/config/rental-points'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { DEFAULT_RENTAL_POINT_ID, rentalPoints } from '#shared/config/rental-points'

export const useRentalPointStore = defineStore(
  'rentalPoint',
  () => {
    const selectedRentalPointId = ref<string | null>(DEFAULT_RENTAL_POINT_ID)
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
      const normalizedId = id?.trim() || DEFAULT_RENTAL_POINT_ID

      if (!normalizedId || !rentalPoints.some(point => point.id === normalizedId)) {
        return
      }

      selectedRentalPointId.value = normalizedId
    }

    watch(
      selectedRentalPointId,
      (value) => {
        if (!value || !rentalPoints.some(point => point.id === value)) {
          selectedRentalPointId.value = DEFAULT_RENTAL_POINT_ID
        }
      },
      { immediate: true }
    )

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
