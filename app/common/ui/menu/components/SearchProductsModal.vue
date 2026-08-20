<script lang="ts" setup>
import type { SearchResponse, SearchResponseItem } from '#shared/types/client/response/search.response'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { navigateTo } from '#app'

import { UDrawer, UModal } from '#components'
import { seedCategories } from '#shared/config/seedCategories'

import { apiFetch } from '~/common/api/client'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'

defineProps<{
  quickCategories: string[]
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const searchQuery = ref('')
const items = ref<SearchResponseItem[]>([])
const page = ref(1)
const total = ref(0)
const hasMore = ref(false)
const isLoading = ref(false)
const isLoadingMore = ref(false)
const loadMoreTrigger = ref<HTMLDivElement | null>(null)
const resultsContainer = ref<HTMLDivElement | null>(null)
const lastSubmittedQuery = ref('')
const activeRequestId = ref(0)
const showAllCategoryMatches = ref(false)
const showAllSubCategoryMatches = ref(false)

let intersectionObserver: IntersectionObserver | null = null

const normalizedQuery = computed(() => {
  return searchQuery.value.trim()
})

const hasQuery = computed(() => {
  return normalizedQuery.value.length > 0
})

const matchedCategories = computed(() => {
  const query = normalizedQuery.value.toLowerCase()

  if (!query) {
    return []
  }

  return seedCategories.filter(category => category.name.toLowerCase().includes(query))
})

const matchedSubCategories = computed(() => {
  const query = normalizedQuery.value.toLowerCase()

  if (!query) {
    return []
  }

  return seedCategories.flatMap((category) => {
    return category.subCategories
      .filter(subCategory => subCategory.name.toLowerCase().includes(query))
      .map(subCategory => ({
        ...subCategory,
        categoryName: category.name,
        categorySlug: category.slug
      }))
  })
})

const visibleCategoryMatches = computed(() => {
  return showAllCategoryMatches.value ? matchedCategories.value : matchedCategories.value.slice(0, 3)
})

const visibleSubCategoryMatches = computed(() => {
  return showAllSubCategoryMatches.value ? matchedSubCategories.value : matchedSubCategories.value.slice(0, 3)
})

const hasNavigationMatches = computed(() => {
  return matchedCategories.value.length > 0 || matchedSubCategories.value.length > 0
})

const isEmpty = computed(() => {
  return hasQuery.value && !isLoading.value && items.value.length === 0 && !hasNavigationMatches.value
})

function clearResults() {
  items.value = []
  page.value = 1
  total.value = 0
  hasMore.value = false
  isLoading.value = false
  isLoadingMore.value = false
  lastSubmittedQuery.value = ''
}

function resetNavigationMatchesState() {
  showAllCategoryMatches.value = false
  showAllSubCategoryMatches.value = false
}

async function fetchSearchPage(targetPage: number, useDebounce: boolean) {
  const query = normalizedQuery.value

  if (!query) {
    clearResults()
    return
  }

  const requestId = activeRequestId.value + 1
  activeRequestId.value = requestId

  if (targetPage === 1) {
    isLoading.value = true
  } else {
    isLoadingMore.value = true
  }

  try {
    const response = await apiFetch<SearchResponse>('/api/catalog/search', {
      method: 'GET',
      query: {
        page: targetPage,
        query
      },
      debounce: useDebounce
        ? {
            ms: 300,
            key: 'catalog-search-modal'
          }
        : undefined
    })

    if (requestId !== activeRequestId.value || query !== normalizedQuery.value) {
      return
    }

    items.value = targetPage === 1 ? response.items : [...items.value, ...response.items]
    page.value = response.page
    total.value = response.total
    hasMore.value = response.hasMore
    lastSubmittedQuery.value = query
  } finally {
    if (requestId === activeRequestId.value) {
      isLoading.value = false
      isLoadingMore.value = false
    }
  }
}

async function searchProducts() {
  await fetchSearchPage(1, true)
}

async function loadMore() {
  if (!hasMore.value || isLoading.value || isLoadingMore.value || !lastSubmittedQuery.value) {
    return
  }

  await fetchSearchPage(page.value + 1, false)
}

async function handleIntersection(entries: IntersectionObserverEntry[]) {
  const [entry] = entries

  if (!entry?.isIntersecting) {
    return
  }

  await loadMore()
}

function stopObserving() {
  if (!intersectionObserver) {
    return
  }

  intersectionObserver.disconnect()
  intersectionObserver = null
}

function startObserving() {
  if (!import.meta.client) {
    return
  }

  stopObserving()

  if (!resultsContainer.value || !loadMoreTrigger.value || !hasMore.value || !isOpen.value) {
    return
  }

  intersectionObserver = new IntersectionObserver(handleIntersection, {
    root: resultsContainer.value,
    rootMargin: '160px 0px',
    threshold: 0.1
  })

  intersectionObserver.observe(loadMoreTrigger.value)
}

function handleQuickCategoryClick(value: string) {
  searchQuery.value = value
}

async function handleCategoryClick(categorySlug: string) {
  isOpen.value = false
  await navigateTo(buildCatalogPath(categorySlug))
}

async function handleSubCategoryClick(categorySlug: string, subCategorySlug: string) {
  isOpen.value = false
  await navigateTo(buildCatalogPath(categorySlug, subCategorySlug))
}

async function handleProductClick(productId: string) {
  isOpen.value = false
  await navigateTo(`/product/${productId}`, { external: true })
}

onMounted(() => {
  startObserving()
})

onBeforeUnmount(() => {
  stopObserving()
})

watch(
  normalizedQuery,
  async (value) => {
    if (!isOpen.value) {
      return
    }

    if (!value) {
      activeRequestId.value += 1
      clearResults()
      resetNavigationMatchesState()
      return
    }

    resetNavigationMatchesState()
    await searchProducts()
  }
)

watch(
  () => isOpen.value,
  async (value) => {
    if (!value) {
      stopObserving()
      resetNavigationMatchesState()
      return
    }

    if (normalizedQuery.value && !items.value.length) {
      await searchProducts()
    }

    startObserving()
  }
)

watch(
  () => [loadMoreTrigger.value, resultsContainer.value, hasMore.value, isOpen.value],
  () => {
    startObserving()
  }
)

const { isMobile } = useDevice()

const overlayComponent = computed(() => {
  return isMobile ? UDrawer : UModal
})

const overlayUi = computed(() => {
  if (isMobile) {
    return {
      content: 'flex h-[92dvh] max-h-[92dvh] flex-col',
      body: 'flex min-h-0 flex-1 flex-col overflow-hidden'
    }
  }

  return {
    content: 'sm:max-w-2xl'
  }
})
</script>

<template>
  <component
    :is="overlayComponent"
    v-model:open="isOpen"
    title="Поиск по товарам и категориям"
    :ui="overlayUi"
  >
    <template #body>
      <div
        class="space-y-5"
        :class="isMobile ? 'flex min-h-0 flex-1 flex-col' : ''"
      >
        <UInput
          v-model="searchQuery"
          icon="i-lucide-search"
          class="w-full"
          size="xl"
          placeholder="Что хотите найти?"
          autofocus
        />

        <div
          v-if="!hasQuery"
          class="space-y-3"
        >
          <p class="text-sm font-medium text-highlighted">
            Популярные запросы
          </p>

          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="item in quickCategories"
              :key="item"
              color="neutral"
              variant="soft"
              size="sm"
              class="rounded-full"
              @click="handleQuickCategoryClick(item)"
            >
              {{ item }}
            </UButton>
          </div>
        </div>

        <div
          v-else
          ref="resultsContainer"
          class="space-y-3 overflow-y-auto pr-1"
          :class="isMobile ? 'min-h-0 flex-1' : 'xl:max-h-[60vh]'"
        >
          <div
            v-if="hasNavigationMatches"
            class="space-y-4"
          >
            <div
              v-if="matchedCategories.length"
              class="space-y-2"
            >
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-highlighted">
                  Категории
                </p>
                <p class="text-xs text-muted">
                  {{ matchedCategories.length }}
                </p>
              </div>

              <div class="space-y-2">
                <button
                  v-for="category in visibleCategoryMatches"
                  :key="category.slug"
                  type="button"
                  class="flex w-full items-center justify-between gap-3 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:border-primary/30 hover:bg-elevated/20"
                  @click="handleCategoryClick(category.slug)"
                >
                  <span class="min-w-0 text-sm font-medium text-highlighted">
                    {{ category.name }}
                  </span>

                  <UIcon
                    name="i-lucide-arrow-up-right"
                    class="size-4 shrink-0 text-muted"
                  />
                </button>
              </div>

              <UButton
                v-if="matchedCategories.length > 3"
                color="neutral"
                variant="ghost"
                size="sm"
                class="-ml-2"
                @click="showAllCategoryMatches = !showAllCategoryMatches"
              >
                {{ showAllCategoryMatches ? 'Свернуть' : 'Показать ещё' }}
              </UButton>
            </div>

            <div
              v-if="matchedSubCategories.length"
              class="space-y-2"
            >
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-highlighted">
                  Подкатегории
                </p>
                <p class="text-xs text-muted">
                  {{ matchedSubCategories.length }}
                </p>
              </div>

              <div class="space-y-2">
                <button
                  v-for="subCategory in visibleSubCategoryMatches"
                  :key="`${subCategory.categorySlug}-${subCategory.slug}`"
                  type="button"
                  class="flex w-full items-center justify-between gap-3 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:border-primary/30 hover:bg-elevated/20"
                  @click="handleSubCategoryClick(subCategory.categorySlug, subCategory.slug)"
                >
                  <div class="min-w-0">
                    <p class="text-sm font-medium text-highlighted">
                      {{ subCategory.name }}
                    </p>
                    <p class="mt-0.5 text-xs text-muted">
                      {{ subCategory.categoryName }}
                    </p>
                  </div>

                  <UIcon
                    name="i-lucide-arrow-up-right"
                    class="size-4 shrink-0 text-muted"
                  />
                </button>
              </div>

              <UButton
                v-if="matchedSubCategories.length > 3"
                color="neutral"
                variant="ghost"
                size="sm"
                class="-ml-2"
                @click="showAllSubCategoryMatches = !showAllSubCategoryMatches"
              >
                {{ showAllSubCategoryMatches ? 'Свернуть' : 'Показать ещё' }}
              </UButton>
            </div>
          </div>

          <div
            v-if="isLoading && !items.length"
            class="space-y-3"
          >
            <div
              v-for="index in 6"
              :key="index"
              class="flex animate-pulse gap-3 rounded-2xl border border-default bg-default p-3"
            >
              <div class="h-20 w-20 shrink-0 rounded-xl bg-elevated/60" />
              <div class="flex min-w-0 flex-1 flex-col justify-center gap-3">
                <div class="h-5 w-3/4 rounded-lg bg-elevated/60" />
                <div class="h-4 w-24 rounded-lg bg-elevated/50" />
              </div>
            </div>
          </div>

          <div
            v-else-if="isEmpty"
            class="rounded-2xl border border-dashed border-default text-sm text-muted"
          >
            По запросу «{{ normalizedQuery }}» ничего не найдено.
          </div>

          <div
            v-else
            class="space-y-3"
          >
            <div
              v-if="items.length"
              class="flex items-center justify-between gap-3"
            >
              <p class="text-sm font-medium text-highlighted">
                Товары
              </p>
              <p class="text-xs text-muted">
                {{ total }}
              </p>
            </div>

            <button
              v-for="item in items"
              :key="item.id"
              type="button"
              class="flex w-full items-center gap-3 rounded-2xl border border-default bg-default p-3 text-left transition hover:border-primary/30 hover:bg-elevated/30"
              @click="handleProductClick(item.id)"
            >
              <img
                :src="item.photo || '/product-mock.png'"
                :alt="item.name"
                class="h-20 w-20 shrink-0 rounded-xl object-cover"
                loading="lazy"
              >

              <div class="min-w-0 flex-1">
                <p class="line-clamp-2 text-sm font-medium text-highlighted sm:text-base">
                  {{ item.name }}
                </p>
                <p class="mt-2 text-sm font-semibold text-highlighted">
                  {{ new Intl.NumberFormat('ru-RU').format(item.dailyPrice) }} руб/сут
                </p>
              </div>
            </button>

            <div
              v-if="isLoadingMore"
              class="flex justify-center py-2"
            >
              <div class="inline-flex items-center gap-2 rounded-full border border-default bg-default px-4 py-2 text-sm text-muted shadow-sm">
                <UIcon
                  name="i-lucide-loader-circle"
                  class="size-4 animate-spin"
                />
                Ищем еще товары...
              </div>
            </div>

            <div
              v-if="hasMore"
              ref="loadMoreTrigger"
              class="h-4 w-full"
              aria-hidden="true"
            />
          </div>
        </div>

        <div
          v-if="hasQuery && total > 0"
          class="text-sm text-muted"
        >
          Найдено товаров: {{ total }}
        </div>
      </div>
    </template>
  </component>
</template>
