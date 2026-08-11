import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface RentalPoint {
  id: string
  label: string
  address: string
  workHours: string
}

export interface RentalPointOption {
  label: string
  value: string
}

const rentalPoints: RentalPoint[] = [
  {
    id: 'suvorova-171',
    label: 'Суворова, 171',
    address: 'Пенза, ул. Суворова, 171',
    workHours: 'Ежедневно с 8:00 до 20:00'
  },
  {
    id: 'tereshkovoy-19',
    label: 'Терешковой, 19',
    address: 'Пенза, ул. Терешковой, 19',
    workHours: 'Ежедневно с 9:00 до 21:00'
  },
  {
    id: 'prospekt-pobedy-88',
    label: 'Пр. Победы, 88',
    address: 'Пенза, пр. Победы, 88',
    workHours: 'Ежедневно с 8:30 до 20:30'
  }
]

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
