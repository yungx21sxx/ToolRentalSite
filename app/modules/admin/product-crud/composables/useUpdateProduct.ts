import type { AdminEditProductDto } from '#shared/types/admin/product-crud'

import { ref } from 'vue'
import { updateAdminProductRequest } from '../api/product-crud.api'

export function useUpdateProduct() {
  const isLoading = ref(false)

  async function execute(payload: AdminEditProductDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await updateAdminProductRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
