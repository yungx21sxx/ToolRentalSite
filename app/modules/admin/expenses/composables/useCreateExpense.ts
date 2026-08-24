import type { AdminCreateExpenseDto } from '#shared/types/admin/dto/expense.dto'

import { ref } from 'vue'
import { createAdminExpenseRequest } from '../api/expenses.api'

export function useCreateExpense() {
  const isLoading = ref(false)

  async function execute(payload: AdminCreateExpenseDto) {
    if (isLoading.value) {
      return null
    }

    isLoading.value = true

    try {
      return await createAdminExpenseRequest(payload)
    } finally {
      isLoading.value = false
    }
  }

  return {
    isLoading,
    execute
  }
}
