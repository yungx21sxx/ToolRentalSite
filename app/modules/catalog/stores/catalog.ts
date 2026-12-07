import type { CatalogCategoriesFetchDto, CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogProductResponseItem } from '#shared/types/client/response/catalog.response'
import type { CategoriesInitResponse } from '#shared/types/client/response/categories-init.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'
import type { CatalogStateSnapshot } from '~/modules/catalog/utils/catalog-dto'

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { createDefaultCatalogFilters, isSameCatalogFilters, isSameCatalogState, normalizeCatalogFilters, normalizeCatalogPage } from '~/modules/catalog/utils/catalog-dto'
import { createCatalogRequests } from '~/modules/catalog/utils/catalog-fetch'

export const useCatalogStore = defineStore('catalog', () => {
  const requests = createCatalogRequests()
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const isLoaded = ref(false)
  const items = ref<CatalogProductResponseItem[]>([])
  const filters = ref<CatalogFilters>(createDefaultCatalogFilters())
  const mode = ref<CatalogMode>('rent')
  const page = ref(1)
  const rentalPointId = ref<string | null>(null)
  const total = ref(0)
  const pageSize = ref(0)
  const hasMore = ref(false)
  const loadedState = ref<CatalogStateSnapshot | null>(null)
  const categoryItems = ref<CategoriesInitResponse>([])
  const isCategoriesLoading = ref(false)
  const loadedCategoriesKey = ref<string | null>(null)
  const initializedPath = ref<string | null>(null)
  const categoriesDto = computed<CatalogCategoriesFetchDto>(() => ({
    mode: mode.value,
    orderType: filters.value.orderType ?? 'self-pickup',
    rentalPointId: mode.value === 'sale' || filters.value.orderType === 'delivery'
      ? null
      : rentalPointId.value
  }))
  const categoriesKey = computed(() => JSON.stringify(categoriesDto.value))
  const isCategoriesLoaded = computed(() => loadedCategoriesKey.value === categoriesKey.value)
  const categories = computed(() => categoryItems.value)
  const currentState = computed<CatalogStateSnapshot>(() => ({
    mode: mode.value,
    filters: filters.value,
    page: page.value,
    rentalPointId: mode.value === 'sale' ? null : rentalPointId.value
  }))
  const isCurrentStateLoaded = computed(() => isSameCatalogState(loadedState.value, currentState.value))
  const isEmpty = computed(() => isLoaded.value && items.value.length === 0)
  const fetchState = {
    isLoading,
    isLoadingMore,
    isLoaded,
    items,
    filters,
    mode,
    page,
    rentalPointId,
    total,
    pageSize,
    hasMore,
    loadedState,
    categoryItems,
    isCategoriesLoading,
    loadedCategoriesKey,
    categoriesDto,
    categoriesKey,
    isCategoriesLoaded
  }

  function setFilters(nextFilters: Partial<CatalogFilters>) {
    const normalizedFilters = normalizeCatalogFilters({
      ...filters.value,
      ...nextFilters
    })

    if (isSameCatalogFilters(filters.value, normalizedFilters)) {
      return
    }

    filters.value = normalizedFilters
  }

  function setPage(value: number) {
    page.value = normalizeCatalogPage(value)
  }

  function setRentalPointId(value: string | null) {
    rentalPointId.value = value?.trim() || null
  }

  function updateFilters(nextFilters: Partial<CatalogFilters>) {
    setFilters(nextFilters)
    setPage(1)
  }

  function updateRentalPoint(nextRentalPointId: string | null) {
    setRentalPointId(nextRentalPointId)
    setPage(1)
  }

  function applyRouteState(nextState: CatalogStateSnapshot) {
    mode.value = nextState.mode
    filters.value = normalizeCatalogFilters(nextState.filters)
    page.value = normalizeCatalogPage(nextState.page)
    rentalPointId.value = nextState.mode === 'sale' ? null : nextState.rentalPointId?.trim() || null
  }

  async function loadCategories() {
    await requests.loadCategories(fetchState)
  }

  async function fetchCatalog(targetPage = page.value, append = false) {
    await requests.fetchCatalog(fetchState, targetPage, append)
  }

  async function loadProducts() {
    if (isCurrentStateLoaded.value) {
      return
    }

    await fetchCatalog()
  }

  async function load() {
    await Promise.all([
      loadCategories(),
      loadProducts()
    ])
  }

  async function loadMore() {
    if (!hasMore.value) {
      return
    }

    await fetchCatalog(page.value + 1, true)
  }

  function clear() {
    requests.clear()
    categoryItems.value = []
    loadedCategoriesKey.value = null
    isCategoriesLoading.value = false
    items.value = []
    filters.value = createDefaultCatalogFilters()
    mode.value = 'rent'
    page.value = 1
    rentalPointId.value = null
    total.value = 0
    pageSize.value = 0
    hasMore.value = false
    isLoading.value = false
    isLoadingMore.value = false
    isLoaded.value = false
    loadedState.value = null
    initializedPath.value = null
  }

  return {
    categoryItems,
    loadedCategoriesKey,
    initializedPath,
    categories,
    isCategoriesLoading,
    isCategoriesLoaded,
    loadCategories,
    loadProducts,
    isLoading,
    isLoadingMore,
    isLoaded,
    isEmpty,
    items,
    filters,
    mode,
    page,
    rentalPointId,
    hasMore,
    total,
    pageSize,
    updateFilters,
    updateRentalPoint,
    applyRouteState,
    load,
    loadMore,
    clear
  }
})
