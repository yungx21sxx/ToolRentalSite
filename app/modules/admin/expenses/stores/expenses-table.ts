import type { ExpensesTableFetchDto } from '#shared/types/admin/dto/expense.dto'
import type { AdminExpenseCategoryOption } from '#shared/types/admin/response/expense.respons'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useAdminExpensesTableStore = defineStore('admin-expenses-table', () => {
  const categoryId = ref<string | null>(null)
  const startDate = ref<string | null>(null)
  const endDate = ref<string | null>(null)
  const categories = ref<AdminExpenseCategoryOption[]>([])

  const categoryOptions = computed(() => {
    return [
      { label: 'Все группы', value: 'all' },
      ...categories.value.map(category => ({
        label: category.name,
        value: category.id
      }))
    ]
  })

  const categoryModel = computed({
    get: () => categoryId.value ?? 'all',
    set: (value: string | number | null) => {
      categoryId.value = typeof value === 'string' && value !== 'all' ? value : null
    }
  })

  const requestBody = computed<ExpensesTableFetchDto>(() => ({
    filters: {
      categoryId: categoryId.value,
      startDate: startDate.value,
      endDate: endDate.value
    }
  }))

  const hasActiveFilters = computed(() => {
    return Boolean(categoryId.value || startDate.value || endDate.value)
  })

  function updateCategories(nextCategories: AdminExpenseCategoryOption[]) {
    categories.value = nextCategories

    const categoryStillExists = categories.value.some(category => category.id === categoryId.value)

    if (!categoryStillExists) {
      categoryId.value = null
    }
  }

  function setDateRange(start: string | null, end: string | null) {
    startDate.value = start || null
    endDate.value = end || null
  }

  function resetFilters() {
    categoryId.value = null
    startDate.value = null
    endDate.value = null
  }

  return {
    categoryId,
    startDate,
    endDate,
    categoryOptions,
    categoryModel,
    requestBody,
    hasActiveFilters,
    updateCategories,
    setDateRange,
    resetFilters
  }
})
