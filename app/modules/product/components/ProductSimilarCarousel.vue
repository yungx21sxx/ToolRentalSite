<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useProductStore } from '~/modules/product/stores/product'
import ProductSimilarCarouselSlider from './ProductSimilarCarouselSlider.vue'

const productStore = useProductStore()
const { similarProducts, isSimilarProductsLoading } = storeToRefs(productStore)

const hasSimilarProducts = computed(() => similarProducts.value.items.length > 0)
</script>

<template>
  <div v-if="isSimilarProductsLoading">
    <div class="mb-5 space-y-2">
      <div class="h-7 w-48 animate-pulse rounded-xl bg-elevated/60" />
      <div class="h-4 w-64 animate-pulse rounded-xl bg-elevated/50" />
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="index in 3"
        :key="index"
        class="overflow-hidden rounded-xl border border-default bg-default"
      >
        <div class="h-[150px] animate-pulse bg-elevated/60" />
        <div class="space-y-3 p-4">
          <div class="h-6 w-3/4 animate-pulse rounded-lg bg-elevated/50" />
          <div class="h-4 w-1/2 animate-pulse rounded-lg bg-elevated/40" />
          <div class="h-5 w-2/3 animate-pulse rounded-lg bg-elevated/50" />
        </div>
      </div>
    </div>
  </div>
  <ClientOnly v-else>
    <ProductSimilarCarouselSlider v-if="hasSimilarProducts" />
  </ClientOnly>
</template>
