<script lang="ts" setup>
import { storeToRefs } from 'pinia'

import { useCategoriesStore } from '../../common/stores/categories'

const categoriesStore = useCategoriesStore()
const { items: categories } = storeToRefs(categoriesStore)

await categoriesStore.load()
</script>

<template>
  <section class="py-6 sm:py-8">
    <UContainer class="space-y-6">
      <div
        v-if="categories.length"
        class="grid gap-2 md:gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      >
        <NuxtLink
          v-for="category in categories"
          :key="category.id"
          :to="`/catalog/${category.slug}`"
          class="group flex h-full flex-col items-center justify-center rounded-3xl border border-default bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
        >
          <div class="relative">
            <div class="flex size-16 items-center justify-center rounded-2xl border border-default/70 bg-primary/5 transition group-hover:border-primary/20 group-hover:bg-primary/10">
              <img
                :src="`/categories-icons/${category.slug}.svg`"
                :alt="category.name"
                class="size-10 object-contain"
                loading="lazy"
              >
            </div>

            <UBadge
              color="error"
              variant="solid"
              size="sm"
              class="absolute -right-1 -top-1 min-w-5 rounded-full justify-center px-1"
            >
              {{ category.productCount }}
            </UBadge>
          </div>

          <div class="mt-4 flex flex-col items-center">
            <h3 class="text-sm font-medium text-highlighted transition group-hover:text-primary md:text-base">
              {{ category.name }}
            </h3>
          </div>
        </NuxtLink>
      </div>

      <UButton
        to="/catalog"
        color="primary"
        icon="i-lucide-arrow-right"
        trailing
        block
        class="sm:hidden"
      >
        Весь каталог
      </UButton>
    </UContainer>
  </section>
</template>
