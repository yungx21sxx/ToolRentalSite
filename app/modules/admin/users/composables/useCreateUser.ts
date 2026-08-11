import type { AdminCreateUserDto } from '#shared/types/admin/user-crud'

import { ref } from 'vue'
import { createAdminUserRequest } from '../api/user-crud.api'

export function useCreateUser() {
  const isLoading = ref(false)

  async function execute(payload: AdminCreateUserDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await createAdminUserRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
