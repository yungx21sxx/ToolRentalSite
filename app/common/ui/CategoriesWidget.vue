<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useSiteStore } from '../stores/site'

const siteStore = useSiteStore()
const { mode, rentCategories, saleCategories } = storeToRefs(siteStore)

const categories = computed(() => {
  return mode.value === 'sale' ? saleCategories.value : rentCategories.value
})

const allCategoriesTo = computed(() => {
  return mode.value === 'sale' ? '/shop/catalog' : '/categories'
})

await siteStore.load()
</script>

<template>
  <section id="main-categories" class="py-6 sm:py-8">
    <UContainer class="space-y-6">
      <div class="flex items-center gap-4">
        <div
          class="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-default bg-primary/10 text-primary"
        >
          <UIcon name="i-lucide-flame" class="size-5" />
        </div>

        <h2 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
          <template v-if="mode === 'sale'">
            Каталог <span class="text-primary">инструмента</span>
          </template>
          <template v-else>
            Популярные <span class="text-primary">категории</span>
          </template>
        </h2>

        <div class="hidden h-px flex-1 bg-linear-to-r from-primary/20 via-primary/5 to-transparent md:block" />

        <UButton
          :to="allCategoriesTo" color="neutral" variant="ghost" icon="i-lucide-arrow-right" trailing
          class="hidden rounded-full md:inline-flex"
        >
          Смотреть все категории
        </UButton>
      </div>

      <UButton
        :to="allCategoriesTo" color="primary" variant="outline" icon="i-lucide-arrow-right" trailing
        class="w-full justify-center rounded-xl md:hidden"
      >
        Смотреть все категории
      </UButton>

      <div
        v-if="categories.length"
        class="grid gap-2 md:gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      >
        <NuxtLink
          v-for="category in categories" :key="category.id"
          :to="mode === 'sale' ? `/shop/catalog/${category.slug}` : `/catalog/${category.slug}`"
          class="group flex h-full flex-col items-center justify-center rounded-2xl border border-default bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
        >
          <div class="relative">
            <div
              class="flex size-16 items-center justify-center rounded-2xl border border-default/70 bg-neutral-50 transition group-hover:border-primary/20 group-hover:bg-primary/10"
            >
              <img
                :src="`/categories-icons/${category.slug}.svg`" :alt="category.name" class="size-10 object-contain"
                loading="lazy"
              >
            </div>

            <UBadge
              color="primary" variant="solid" size="sm"
              class="absolute -right-1 -top-1 min-w-5 rounded-full justify-center px-1"
            >
              {{ category.productCount[mode] }}
            </UBadge>
          </div>

          <div class="mt-4 flex flex-col items-center">
            <h3 class="text-sm font-medium text-highlighted transition group-hover:text-primary md:text-base">
              {{ category.name }}
            </h3>
          </div>
        </NuxtLink>
      </div>
    </UContainer>
  </section>
</template>
