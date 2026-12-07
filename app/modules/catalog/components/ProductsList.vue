<script lang="ts" setup>
import type { LocationQueryRaw } from 'vue-router'
import type { CatalogMode } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CatalogProductResponseItem } from '#shared/types/client/response/catalog.response'

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ProductCard from '~/common/ui/product/ProductCard.vue'

const props = defineProps<{
  items: CatalogProductResponseItem[]
  mode: CatalogMode
  isEmpty: boolean
  isLoaded: boolean
  isLoading: boolean
  isLoadingMore: boolean
  hasMore: boolean
  productQuery: LocationQueryRaw
}>()

const emit = defineEmits<{
  loadMore: []
}>()

const loadMoreTrigger = ref<HTMLDivElement | null>(null)
const isHydrated = ref(false)

let intersectionObserver: IntersectionObserver | null = null

const emptyState = computed(() => {
  if (props.mode === 'sale') {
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
  return !props.isLoaded && (!isHydrated.value || props.isLoading)
})

function handleIntersection(entries: IntersectionObserverEntry[]) {
  const entry = entries[0]

  if (!entry?.isIntersecting || !props.hasMore || props.isLoading || props.isLoadingMore) {
    return
  }

  emit('loadMore')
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

  if (!loadMoreTrigger.value || !props.hasMore) {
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

watch(() => loadMoreTrigger.value, () => {
  startObserving()
})

watch(() => props.hasMore, () => {
  startObserving()
})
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
      v-if="hasMore"
      ref="loadMoreTrigger"
      class="h-4 w-full"
      aria-hidden="true"
    />
  </section>
</template>
