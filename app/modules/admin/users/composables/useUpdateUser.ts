import type { AdminEditUserDto } from '#shared/types/admin/user-crud'

import { ref } from 'vue'
import { updateAdminUserRequest } from '../api/user-crud.api'

export function useUpdateUser() {
  const isLoading = ref(false)

  async function execute(payload: AdminEditUserDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await updateAdminUserRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
