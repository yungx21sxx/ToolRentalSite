import type { AdminCreateBookingDto } from '#shared/types/admin/booking-crud'

import { ref } from 'vue'
import { createAdminBookingRequest } from '../api/booking-crud.api'

export function useCreateBooking() {
  const isLoading = ref(false)

  async function execute(payload: AdminCreateBookingDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await createAdminBookingRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
