import type { CatalogInitCategoryResponse, CategoriesInitResponse } from '#shared/types/client/response/categories-init.response'
import { defineStore } from 'pinia'

import { computed, ref } from 'vue'
import { apiFetch } from '../api/client'

export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<CatalogInitCategoryResponse[]>([])
  const isLoading = ref(false)
  const isLoaded = ref(false)

  const subCategories = computed(() => {
    return items.value.flatMap(category => category.subCategories)
  })

  async function load(force = false) {
    if (isLoading.value) {
      return
    }

    if (isLoaded.value && !force) {
      return
    }

    isLoading.value = true

    try {
      const response = await apiFetch<CategoriesInitResponse>('/api/categories/init')
      items.value = response
      isLoaded.value = true
    } finally {
      isLoading.value = false
    }
  }

  function clear() {
    items.value = []
    isLoaded.value = false
  }

  return {
    items,
    isLoading,
    isLoaded,
    subCategories,
    load,
    clear
  }
})
