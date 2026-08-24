import type {
  AdminExpenseFormCategoryOption,
  AdminExpenseFormData,
  AdminExpenseFormRentalPointOption,
  AdminExpenseFormState
} from '../types/form'

import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

function formatDateForInput(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function createEmptyState(): AdminExpenseFormState {
  return {
    title: '',
    amount: 0,
    expenseDate: formatDateForInput(new Date()),
    rentalPointId: '',
    comment: '',
    categoryMode: 'existing',
    categoryId: '',
    newCategoryName: ''
  }
}

function sortCategories(categories: AdminExpenseFormCategoryOption[]) {
  return [...categories].sort((left, right) => left.name.localeCompare(right.name, 'ru'))
}

export const useAdminExpenseFormStore = defineStore('admin-expense-form', () => {
  const state = reactive<AdminExpenseFormState>(createEmptyState())
  const categories = ref<AdminExpenseFormCategoryOption[]>([])
  const rentalPoints = ref<AdminExpenseFormRentalPointOption[]>([])

  function resetState() {
    Object.assign(state, createEmptyState())
  }

  function initialize(response: AdminExpenseFormData) {
    categories.value = sortCategories(response.categories)
    rentalPoints.value = response.rentalPoints

    Object.assign(state, {
      ...createEmptyState(),
      categoryMode: response.categories.length ? 'existing' : 'new'
    } satisfies AdminExpenseFormState)
  }

  function setCategoryMode(mode: AdminExpenseFormState['categoryMode']) {
    state.categoryMode = mode

    if (mode === 'existing') {
      state.newCategoryName = ''
      return
    }

    state.categoryId = ''
  }

  function applyCreatedCategory(category: AdminExpenseFormCategoryOption) {
    const exists = categories.value.some(item => item.id === category.id)

    categories.value = sortCategories(
      exists
        ? categories.value
        : [...categories.value, category]
    )

    state.categoryMode = 'existing'
    state.categoryId = category.id
    state.newCategoryName = ''
  }

  function buildCreatePayload() {
    return {
      title: state.title.trim(),
      amount: Number(state.amount) || 0,
      expenseDate: state.expenseDate,
      rentalPointId: state.rentalPointId || null,
      comment: state.comment.trim() || null,
      categoryId: state.categoryMode === 'existing'
        ? state.categoryId || null
        : null,
      newCategoryName: state.categoryMode === 'new'
        ? state.newCategoryName.trim() || null
        : null
    }
  }

  function resetForm() {
    const mode = categories.value.length ? 'existing' : 'new'

    Object.assign(state, {
      ...createEmptyState(),
      categoryMode: mode
    } satisfies AdminExpenseFormState)
  }

  function clear() {
    categories.value = []
    rentalPoints.value = []
    resetState()
  }

  return {
    state,
    categories,
    rentalPoints,
    initialize,
    setCategoryMode,
    applyCreatedCategory,
    buildCreatePayload,
    resetForm,
    clear
  }
})
