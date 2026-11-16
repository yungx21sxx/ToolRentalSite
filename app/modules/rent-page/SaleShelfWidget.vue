<script lang="ts" setup>
import type { ShopHomeCategoryShelf, ShopHomeProductsResponse } from '#shared/types/client/response/shop-product.response'

import { onMounted, ref } from 'vue'

import SaleCategoryCarousel from '~/modules/rent-page/SaleCategoryCarousel.vue'

const pending = ref(true)
const categories = ref<ShopHomeCategoryShelf[]>([])

onMounted(async () => {
  try {
    const response = await $fetch<ShopHomeProductsResponse>('/api/shop/home-products')
    categories.value = response.categories
  }
  finally {
    pending.value = false
  }
})
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-10">
      <div
        v-if="pending"
        class="space-y-10"
      >
        <div
          v-for="group in 2"
          :key="group"
        >
          <div class="mb-5 flex items-center gap-3">
            <div class="size-10 shrink-0 animate-pulse rounded-2xl bg-elevated/60" />
            <div class="h-7 w-48 animate-pulse rounded-xl bg-elevated/60" />
            <div class="hidden h-px flex-1 bg-elevated/50 sm:block" />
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
      </div>

      <ClientOnly v-else>
        <div
          v-if="categories.length"
          class="space-y-10"
        >
          <SaleCategoryCarousel
            v-for="category in categories"
            :key="category.id"
            :category="category"
          />
        </div>

        <div
          v-else
          class="rounded-3xl border border-dashed border-default bg-elevated/30 p-8 text-center"
        >
          <p class="text-base font-medium text-highlighted">
            Сейчас на витрине нет товаров для продажи
          </p>
          <p class="mt-2 text-sm text-muted">
            Актуальные товары смотрите в каталоге.
          </p>
        </div>
      </ClientOnly>
    </UContainer>
  </section>
</template>
