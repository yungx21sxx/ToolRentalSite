<script lang="ts" setup>
import type { SearchResponse, SearchResponseItem } from '#shared/types/client/response/search.response'

import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { navigateTo } from '#app'

import { UDrawer, UModal } from '#components'

import { apiFetch } from '~/common/api/client'
import { useSiteStore } from '~/common/stores/site'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'

const isOpen = defineModel<boolean>('open', {
  default: false
})

const siteStore = useSiteStore()
const { mode, rentCategories, saleCategories } = storeToRefs(siteStore)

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

const popularCategories = computed(() => {
  const source = mode.value === 'sale' ? saleCategories.value : rentCategories.value
  return source.slice(0, 5)
})

const matchedCategories = computed(() => {
  const query = normalizedQuery.value.toLowerCase()

  if (!query) {
    return []
  }

  const source = mode.value === 'sale' ? saleCategories.value : rentCategories.value

  return source.filter(category => category.productCount[mode.value] > 0 && category.name.toLowerCase().includes(query))
})

const matchedSubCategories = computed(() => {
  const query = normalizedQuery.value.toLowerCase()

  if (!query) {
    return []
  }

  const source = mode.value === 'sale' ? saleCategories.value : rentCategories.value

  return source.flatMap((category) => {
    return category.subCategories
      .filter(subCategory => subCategory.productCount[mode.value] > 0 && subCategory.name.toLowerCase().includes(query))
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
const showSearchHintCard = computed(() => {
  return !hasQuery.value
})

function getCategoryIconSrc(categorySlug: string) {
  return `/categories-icons/${categorySlug}.svg`
}

function highlightMatchedText(value: string) {
  const query = normalizedQuery.value

  if (!query) {
    return value
  }

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  return value.replace(
    new RegExp(`(${escapedQuery})`, 'gi'),
    '<span class="font-semibold">$1</span>'
  )
}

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
        query,
        mode: mode.value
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

function categoryPath(categorySlug: string, subCategorySlug?: string) {
  if (mode.value === 'sale') {
    return subCategorySlug
      ? `/shop/catalog/${categorySlug}/${subCategorySlug}`
      : `/shop/catalog/${categorySlug}`
  }

  return buildCatalogPath(categorySlug, subCategorySlug)
}

async function handleCategoryClick(categorySlug: string) {
  isOpen.value = false
  await navigateTo(categoryPath(categorySlug))
}

async function handleSubCategoryClick(categorySlug: string, subCategorySlug: string) {
  isOpen.value = false
  await navigateTo(categoryPath(categorySlug, subCategorySlug))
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

    await siteStore.load()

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
      content: 'flex h-[92dvh] max-h-[92dvh] flex-col overflow-hidden rounded-[28px] bg-linear-to-br from-primary/5 via-white to-white shadow-[0_24px_80px_rgba(15,23,42,0.18)]',
      header: 'border-0 bg-transparent p-0 sm:p-0',
      body: 'flex min-h-0 flex-1 flex-col overflow-hidden p-0'
    }
  }

  return {
    content: 'overflow-hidden rounded-[32px] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.16)] min-w-[640px]',
    header: 'p-0 sm:p-0 border-0 min-w-[640px]',
    body: 'p-0'
  }
})
</script>

<template>
  <component
    :is="overlayComponent"
    v-model:open="isOpen"
    :ui="overlayUi"
  >
    <template #header>
      <div
        class="w-full"
        :class="isMobile ? 'pb-4 pt-3' : 'bg-linear-to-br from-primary/5 via-white to-white sm:px-5 md:pt-5'"
      >
        <div
          class="flex w-full gap-4"
          :class="isMobile ? 'items-start' : 'items-start justify-between'"
        >
          <div class="flex items-start gap-3">
            <div
              class="shrink-0 rounded-2xl border border-primary/15 bg-primary/10 text-primary"
              :class="isMobile ? 'flex size-12 items-center justify-center' : 'flex size-10 items-center justify-center'"
            >
              <UIcon
                name="i-lucide-search"
                :class="isMobile ? 'size-6' : 'size-5'"
              />
            </div>

            <div class="min-w-0">
              <p
                class="font-semibold text-highlighted"
                :class="isMobile ? 'text-base leading-tight' : 'text-[18px] mb-2'"
              >
                Умный поиск по каталогу
              </p>
              <p
                class="text-muted"
                :class="isMobile ? 'mt-1 mb-4 text-sm leading-snug' : 'text-xs'"
              >
                Ищи по названиям категорий, подкатегорий и карточек товаров.
              </p>
            </div>
          </div>

          <button
            type="button"
            class="flex shrink-0 items-center justify-center rounded-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            :class="isMobile ? 'mt-0.5 size-9' : 'size-10'"
            aria-label="Закрыть поиск"
            @click="isOpen = false"
          >
            <UIcon
              name="i-lucide-x"
              class="size-5"
            />
          </button>
        </div>

        <div
          class="flex items-center justify-between rounded-full border border-slate-200 bg-white text-left text-sm text-slate-500 transition focus-within:border-primary/30 focus-within:text-slate-900 focus-within:shadow-md"
          :class="isMobile ? 'mt-3 h-12 px-2.5' : 'mt-4 h-11 px-2'"
        >
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <span
              class="flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"
              :class="isMobile ? 'h-9 w-9' : 'h-8 w-8'"
            >
              <UIcon
                name="i-lucide-search"
                class="size-4 shrink-0"
              />
            </span>

            <input
              v-model="searchQuery"
              type="text"
              class="min-w-0 flex-1 border-0 bg-transparent p-0 text-slate-900 outline-none placeholder:text-slate-500"
              :class="isMobile ? 'text-base' : 'text-sm'"
              placeholder="Например, перфоратор, генераторы или сварка"
              autofocus
            >
          </div>
        </div>
      </div>
    </template>

    <template #body>
      <div :class="isMobile ? 'flex min-h-0 flex-1 flex-col' : 'flex flex-col'">
        <div :class="isMobile ? 'flex min-h-0 flex-1 flex-col space-y-5' : 'space-y-5'">
          <div
            v-if="!hasQuery"
            class="space-y-3"
          >
            <p class="text-sm font-medium text-highlighted">
              Популярные запросы
            </p>

            <div class="flex flex-wrap gap-2">
              <UButton
                v-for="category in popularCategories"
                :key="category.id"
                color="neutral"
                variant="soft"
                size="xs"
                class="rounded-full"
                @click="handleQuickCategoryClick(category.name)"
              >
                {{ category.name }}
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
                    class="flex w-full items-center justify-between gap-3 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-primary/20 hover:bg-elevated/20"
                    @click="handleCategoryClick(category.slug)"
                  >
                    <div class="flex min-w-0 items-center gap-3">
                      <div class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white">
                        <img
                          :src="getCategoryIconSrc(category.slug)"
                          :alt="category.name"
                          class="size-7 object-contain"
                          loading="lazy"
                        >
                      </div>

                      <div class="min-w-0">
                        <p
                          class="truncate text-sm font-medium text-highlighted"
                          v-html="highlightMatchedText(category.name)"
                        />
                      </div>
                    </div>

                    <UIcon
                      name="i-lucide-arrow-up-right"
                      class="size-4 shrink-0 text-primary"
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
                    class="flex w-full items-center justify-between gap-3 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-primary/20 hover:bg-elevated/20"
                    @click="handleSubCategoryClick(subCategory.categorySlug, subCategory.slug)"
                  >
                    <div class="flex min-w-0 items-center gap-3">
                      <div class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white">
                        <img
                          :src="getCategoryIconSrc(subCategory.categorySlug)"
                          :alt="subCategory.categoryName"
                          class="size-7 object-contain"
                          loading="lazy"
                        >
                      </div>

                      <div class="min-w-0">
                        <p
                          class="truncate text-sm font-medium text-highlighted"
                          v-html="highlightMatchedText(subCategory.name)"
                        />
                        <p
                          class="mt-0.5 truncate text-xs text-muted"
                          v-html="highlightMatchedText(subCategory.categoryName)"
                        />
                      </div>
                    </div>

                    <UIcon
                      name="i-lucide-arrow-up-right"
                      class="size-4 shrink-0 text-primary"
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
                class="flex animate-pulse gap-3 rounded-2xl p-2"
              >
                <div class="size-16 shrink-0 rounded-2xl bg-elevated/60" />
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

              <div class="divide-y divide-default">
                <button
                  v-for="item in items"
                  :key="item.id"
                  type="button"
                  class="flex w-full items-center gap-3 py-3 text-left transition first:pt-1 hover:bg-elevated/40"
                  @click="handleProductClick(item.id)"
                >
                  <div class="size-16 shrink-0 overflow-hidden rounded-2xl bg-[#f7f4f2]">
                    <img
                      v-if="item.photo"
                      :src="item.photo"
                      :alt="item.name"
                      class="size-full aspect-square object-cover"
                      loading="lazy"
                    >
                    <div
                      v-else
                      class="relative flex size-full flex-col items-center justify-center gap-1 bg-[#f7f4f2]"
                    >
                      <div class="absolute size-10 rounded-full bg-primary/15 blur-xl" />
                      <div class="relative flex size-8 items-center justify-center rounded-xl border border-primary/15 bg-white/90 shadow-sm">
                        <UIcon name="i-lucide-image" class="size-4 text-primary" />
                      </div>
                      <span class="relative text-[10px] font-medium leading-none text-muted">нет фото</span>
                    </div>
                  </div>

                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[11px] uppercase tracking-[0.06em] text-muted">
                      {{ item.categoryName }}
                    </p>
                    <p class="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-highlighted">
                      {{ item.name }}
                    </p>
                  </div>

                  <div class="shrink-0 text-right">
                    <p class="text-[10px] uppercase tracking-[0.06em] text-muted">
                      {{ mode === 'sale' ? 'Цена' : 'Сутки' }}
                    </p>
                    <p class="mt-1 text-sm font-semibold leading-none text-primary">
                      {{ new Intl.NumberFormat('ru-RU').format(item.dailyPrice) }}
                      <span class="text-xs font-medium text-muted">руб</span>
                    </p>
                  </div>
                </button>
              </div>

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

          <div
            v-if="showSearchHintCard"
            class="rounded-[28px] border border-slate-200/80 bg-slate-50/80 p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
          >
            <div class="flex items-start gap-3">
              <div class="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary">
                <UIcon
                  name="i-lucide-compass"
                  class="size-5"
                />
              </div>

              <div class="space-y-1">
                <p class="text-sm font-semibold text-highlighted">
                  Быстрая навигация по каталогу
                </p>
                <p class="text-sm text-muted">
                  Здесь можно найти категории, подкатегории и товары. Начни с общего запроса и сразу перейди в нужный раздел каталога.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </component>
</template>
