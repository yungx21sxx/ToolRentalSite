<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, buildCatalogRouteQueryFromFilters } from '../utils/catalog-dto'

const catalogStore = useCatalogStore()
const { categories, isCategoriesLoading, filters, rentalPointId } = storeToRefs(catalogStore)

const orderedCategories = computed(() => {
  const selectedSlug = filters.value.category
  if (!selectedSlug) {
    return categories.value
  }

  const selectedIndex = categories.value.findIndex(category => category.slug === selectedSlug)
  const selected = categories.value[selectedIndex]
  if (!selected || selectedIndex <= 0) {
    return categories.value
  }

  return [
    selected,
    ...categories.value.slice(0, selectedIndex),
    ...categories.value.slice(selectedIndex + 1)
  ]
})

function getCategoryHref(categorySlug: string) {
  return buildCatalogPath(categorySlug)
}

function getSubCategoryHref(categorySlug: string, subCategorySlug: string) {
  return buildCatalogPath(categorySlug, subCategorySlug)
}

function getCategoryRoute(categorySlug: string) {
  return {
    path: getCategoryHref(categorySlug),
    query: buildCatalogRouteQueryFromFilters({
      ...filters.value,
      category: categorySlug,
      subcategory: null
    }, 1, rentalPointId.value)
  }
}

function getSubCategoryRoute(categorySlug: string, subCategorySlug: string) {
  return {
    path: getSubCategoryHref(categorySlug, subCategorySlug),
    query: buildCatalogRouteQueryFromFilters({
      ...filters.value,
      category: categorySlug,
      subcategory: subCategorySlug
    }, 1, rentalPointId.value)
  }
}

async function navigateToCategory(categorySlug: string) {
  catalogStore.selectCategory(categorySlug)
}

async function navigateToSubCategory(categorySlug: string, subCategorySlug: string) {
  catalogStore.selectSubcategory(categorySlug, subCategorySlug)
}

function isCategoryActive(categorySlug: string) {
  return filters.value.category === categorySlug
}

function isSubCategoryActive(categorySlug: string, subCategorySlug: string) {
  return filters.value.category === categorySlug
    && filters.value.subcategory === subCategorySlug
}
</script>

<template>
  <aside class="hidden w-72 shrink-0 md:block">
    <div class="sticky top-28 rounded-3xl border border-default bg-default p-3">
      <div class="border-b border-default px-3 pb-3">
        <h2 class="mt-1 text-lg font-semibold text-highlighted">
          Категории
        </h2>
      </div>

      <div v-if="isCategoriesLoading" class="flex justify-center py-6">
        <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" aria-label="Загрузка категорий" />
      </div>
      <p v-else-if="categories.length === 0" class="px-3 py-6 text-sm text-muted">
        Нет доступных категорий
      </p>
      <nav
        v-else
        aria-label="Категории каталога"
        class="mt-3 flex flex-col gap-1"
      >
        <UPopover
          v-for="category in orderedCategories"
          :key="category.id"
          :content="{
            align: 'start',
            side: 'right',
            sideOffset: 8
          }"
          mode="hover"
          :open-delay="80"
          :close-delay="100"
        >
          <NuxtLink
            :to="getCategoryRoute(category.slug)"
            class="group flex items-center gap-3 rounded-2xl px-3 py-3 transition"
            :class="isCategoryActive(category.slug)
              ? 'bg-primary/8 text-primary'
              : 'text-highlighted hover:bg-elevated/70'"
            @click.prevent="navigateToCategory(category.slug)"
          >
            <div
              class="flex size-11 shrink-0 items-center justify-center rounded-2xl transition"
              :class="isCategoryActive(category.slug) ? 'bg-primary/12' : 'bg-elevated/70 group-hover:bg-primary/8'"
            >
              <img
                :src="`/categories-icons/${category.slug}.svg`"
                :alt="category.name"
                class="size-7 object-contain"
                loading="lazy"
              >
            </div>

            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">
                {{ category.name }}
              </p>
              <p class="mt-0.5 text-xs text-muted">
                {{ category.productCount }} товаров
              </p>
            </div>

            <UIcon
              v-if="category.subCategories.length"
              name="i-lucide-chevron-right"
              class="size-4 shrink-0 text-muted transition group-hover:text-primary"
            />
          </NuxtLink>

          <template #content>
            <div class="w-80 bg-default p-2 rounded-xl">
              <div class="border-b border-default px-3 pb-2 pt-1">
                <p class="text-sm font-semibold text-highlighted">
                  {{ category.name }}
                </p>
                <p class="mt-1 text-xs text-muted">
                  Подкатегорий: {{ category.subCategories.length }}
                </p>
              </div>

              <div class="mt-2 flex flex-col gap-1">
                <NuxtLink
                  v-for="subCategory in category.subCategories"
                  :key="subCategory.id"
                  :to="getSubCategoryRoute(category.slug, subCategory.slug)"
                  class="flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition"
                  :class="isSubCategoryActive(category.slug, subCategory.slug)
                    ? 'bg-primary/8 text-primary'
                    : 'hover:bg-elevated/70'"
                  @click.prevent="navigateToSubCategory(category.slug, subCategory.slug)"
                >
                  <span class="min-w-0 break-words text-sm font-medium text-highlighted">
                    {{ subCategory.name }}
                  </span>

                  <UBadge
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    class="shrink-0"
                  >
                    {{ subCategory.productCount }}
                  </UBadge>
                </NuxtLink>
              </div>
            </div>
          </template>
        </UPopover>
      </nav>
    </div>
  </aside>
</template>
