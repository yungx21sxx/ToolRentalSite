import type { AdminCreateProductDto } from '#shared/types/admin/product-crud'

import { ref } from 'vue'
import { createAdminProductRequest } from '../api/product-crud.api'

export function useCreateProduct() {
  const isLoading = ref(false)

  async function execute(payload: AdminCreateProductDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await createAdminProductRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
