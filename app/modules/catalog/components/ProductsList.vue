<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ProductCard from '~/common/ui/product/ProductCard.vue'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogRouteQueryFromFilters } from '../utils/catalog-dto'

const catalogStore = useCatalogStore()
const { filters, items, isEmpty, isLoaded, isLoading, isLoadingMore, mode, pagination, rentalPointId } = storeToRefs(catalogStore)
const loadMoreTrigger = ref<HTMLDivElement | null>(null)
const isHydrated = ref(false)

let intersectionObserver: IntersectionObserver | null = null

const productQuery = computed(() => {
  return buildCatalogRouteQueryFromFilters(filters.value, 1, rentalPointId.value)
})

const emptyState = computed(() => {
  if (mode.value === 'sale') {
    return {
      title: 'Нет товаров для покупки',
      description: 'Товары в этой категории недоступны для покупки.'
    }
  }

  return {
    title: 'Нет товаров для аренды',
    description: 'Товары в этой категории недоступны для аренды.'
  }
})

const showSkeleton = computed(() => {
  return !isLoaded.value && (!isHydrated.value || isLoading.value)
})

async function handleIntersection(entries: IntersectionObserverEntry[]) {
  const [entry] = entries

  if (!entry?.isIntersecting || !pagination.value.hasMore || isLoading.value || isLoadingMore.value) {
    return
  }

  await catalogStore.loadMore()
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

  if (!loadMoreTrigger.value || !pagination.value.hasMore) {
    return
  }

  intersectionObserver = new IntersectionObserver(handleIntersection, {
    rootMargin: '240px 0px',
    threshold: 0.1
  })

  intersectionObserver.observe(loadMoreTrigger.value)
}

onMounted(() => {
  isHydrated.value = true
  startObserving()
})

onBeforeUnmount(() => {
  stopObserving()
})

watch(
  () => loadMoreTrigger.value,
  () => {
    startObserving()
  }
)

watch(
  () => pagination.value.hasMore,
  () => {
    startObserving()
  }
)
</script>

<template>
  <section class="space-y-6">
    <div
      v-if="showSkeleton"
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div
        v-for="index in 8"
        :key="index"
        class="overflow-hidden rounded-xl border border-default bg-default shadow-sm"
      >
        <div class="animate-pulse">
          <div class="h-[150px] w-full bg-elevated/60" />
          <div class="space-y-3 p-4">
            <USkeleton class="h-6 w-3/4 rounded-lg" />
            <USkeleton class="h-4 w-full rounded-lg" />
            <USkeleton class="h-4 w-2/3 rounded-lg" />
            <USkeleton class="h-10 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>

    <UEmpty
      v-else-if="isEmpty"
      class="rounded-2xl"
      icon="i-lucide-package-search"
      :title="emptyState.title"
      :description="emptyState.description"
    />

    <div
      v-else
      class="grid gap-2 sm:gap-4 grid-cols-2 xl:grid-cols-4"
    >
      <ProductCard
        v-for="product in items"
        :key="product.id"
        :product="product"
        :price-unit="mode === 'sale' ? 'item' : 'day'"
        :to="mode === 'sale'
          ? `/shop/product/${product.id}`
          : {
            path: `/product/${product.id}`,
            query: productQuery
          }"
      />
    </div>

    <div
      v-if="isLoadingMore"
      class="flex justify-center"
    >
      <div class="inline-flex items-center gap-2 rounded-full border border-default bg-default px-4 py-2 text-sm text-muted shadow-sm">
        <UIcon
          name="i-lucide-loader-circle"
          class="size-4 animate-spin"
        />
        Загружаем еще товары...
      </div>
    </div>

    <div
      v-if="pagination.hasMore"
      ref="loadMoreTrigger"
      class="h-4 w-full"
      aria-hidden="true"
    />
  </section>
</template>
