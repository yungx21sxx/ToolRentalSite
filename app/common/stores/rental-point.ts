import type { RentalPoint, RentalPointOption } from '#shared/config/rental-points'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { DEFAULT_RENTAL_POINT_ID, rentalPoints } from '#shared/config/rental-points'
import { apiFetch } from '../api/client'

function mapRentalPointOptions(points: RentalPoint[]) {
  return points.map(point => ({
    label: point.label,
    value: point.id
  }))
}

export const useRentalPointStore = defineStore(
  'rentalPoint',
  () => {
    const availableRentalPoints = ref<RentalPoint[]>([...rentalPoints])
    const selectedRentalPointId = ref<string | null>(availableRentalPoints.value[0]?.id ?? DEFAULT_RENTAL_POINT_ID)
    const rentalPointOptions = ref<RentalPointOption[]>(mapRentalPointOptions(availableRentalPoints.value))

    const selectedRentalPoint = computed(() => {
      return availableRentalPoints.value.find(point => point.id === selectedRentalPointId.value) ?? null
    })

    async function loadRentalPoints() {
      const response = await apiFetch<RentalPoint[]>('/api/init/rental-points')
      availableRentalPoints.value = response
      rentalPointOptions.value = mapRentalPointOptions(response)

      if (!response.some(point => point.id === selectedRentalPointId.value)) {
        selectedRentalPointId.value = response[0]?.id ?? null
      }
    }

    function setSelectedRentalPoint(id: string | null) {
      const normalizedId = id?.trim() || availableRentalPoints.value[0]?.id || null

      if (!normalizedId || !availableRentalPoints.value.some(point => point.id === normalizedId)) {
        return
      }

      selectedRentalPointId.value = normalizedId
    }

    watch(
      selectedRentalPointId,
      (value) => {
        if (!value || !availableRentalPoints.value.some(point => point.id === value)) {
          selectedRentalPointId.value = availableRentalPoints.value[0]?.id ?? null
        }
      },
      { immediate: true }
    )

    return {
      rentalPoints: availableRentalPoints,
      rentalPointOptions,
      selectedRentalPointId,
      selectedRentalPoint,
      loadRentalPoints,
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
