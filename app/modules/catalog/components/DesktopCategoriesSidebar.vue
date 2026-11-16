<script lang="ts" setup>
import { useCatalogCategoryNav } from '../composables/useCatalogCategoryNav'
import CatalogSubcategoryLink from './CatalogSubcategoryLink.vue'

const {
  categories,
  mode,
  categoryIconSrc,
  categoryRoute,
  isCategoriesLoading,
  isCategoryActive,
  isSubCategoryActive,
  orderedCategories,
  selectCategory,
  selectSubcategory,
  subcategoryRoute
} = useCatalogCategoryNav()
</script>

<template>
  <aside class="hidden w-72 shrink-0 md:block">
    <div class="sticky top-28 rounded-3xl border border-default bg-default p-3">
      <div class="border-b border-default px-3 pb-3">
        <h2 class="mt-1 text-lg font-semibold text-highlighted">
          Категории
        </h2>
      </div>

      <div v-if="isCategoriesLoading && categories.length === 0" class="flex justify-center py-6">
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
            :to="categoryRoute(category.slug)"
            class="group flex items-center gap-3 rounded-2xl px-3 py-3 transition"
            :class="isCategoryActive(category.slug)
              ? 'bg-primary/8 text-primary'
              : 'text-highlighted hover:bg-elevated/70'"
            @click.prevent="selectCategory(category.slug)"
          >
            <div
              class="flex size-11 shrink-0 items-center justify-center rounded-2xl transition"
              :class="isCategoryActive(category.slug) ? 'bg-primary/12' : 'bg-elevated/70 group-hover:bg-primary/8'"
            >
              <img
                :src="categoryIconSrc(category.slug)"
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
                {{ category.productCount[mode] }} товаров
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
                <CatalogSubcategoryLink
                  v-for="subCategory in category.subCategories"
                  :key="subCategory.id"
                  :to="subcategoryRoute(category.slug, subCategory.slug)"
                  :active="isSubCategoryActive(category.slug, subCategory.slug)"
                  :label="subCategory.name"
                  :count="subCategory.productCount[mode]"
                  @click="selectSubcategory(category.slug, subCategory.slug)"
                />
              </div>
            </div>
          </template>
        </UPopover>
      </nav>
    </div>
  </aside>
</template>
