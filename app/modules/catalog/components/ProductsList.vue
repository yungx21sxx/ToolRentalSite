<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ProductCard from '~/common/ui/product/ProductCard.vue'
import { useCatalogStore } from '../stores/catalog'

const catalogStore = useCatalogStore()
const { filters, items, isEmpty, isLoaded, isLoading, isLoadingMore, pagination, rentalPointId } = storeToRefs(catalogStore)
const loadMoreTrigger = ref<HTMLDivElement | null>(null)
const isHydrated = ref(false)

let intersectionObserver: IntersectionObserver | null = null

const productQuery = computed(() => ({
  orderType: filters.value.orderType ?? undefined,
  startDate: filters.value.startDate ?? undefined,
  endDate: filters.value.endDate ?? undefined,
  rentalPointId: filters.value.orderType === 'self-pickup'
    ? rentalPointId.value ?? undefined
    : undefined
}))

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
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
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

    <div
      v-else-if="isEmpty"
      class="rounded-3xl border border-dashed border-default bg-elevated/30 p-8 text-center"
    >
      <p class="text-base font-medium text-highlighted">
        Товары не найдены
      </p>
      <p class="mt-2 text-sm text-muted">
        Попробуйте изменить даты или сортировку.
      </p>
    </div>

    <div
      v-else
      class="grid gap-2 sm:gap-4 grid-cols-2 xl:grid-cols-3"
    >
      <ProductCard
        v-for="product in items"
        :key="product.id"
        :product="product"
        :to="{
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
