import type { AdminEditBookingDto } from '#shared/types/admin/booking-crud'

import { ref } from 'vue'
import { updateAdminBookingRequest } from '../api/booking-crud.api'

export function useUpdateBooking() {
  const isLoading = ref(false)

  async function execute(payload: AdminEditBookingDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await updateAdminBookingRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
