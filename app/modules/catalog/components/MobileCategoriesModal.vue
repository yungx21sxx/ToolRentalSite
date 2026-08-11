<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { useCategoriesStore } from '../../../common/stores/categories'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, buildCatalogRouteQueryFromFilters } from '../utils/catalog-dto'

const isOpen = defineModel<boolean>('open', {
  default: false
})

const categoriesStore = useCategoriesStore()
const catalogStore = useCatalogStore()
const { items: categories, isLoaded } = storeToRefs(categoriesStore)
const { filters, rentalPointId } = storeToRefs(catalogStore)
const openedCategoryValues = ref<string[]>([])

const accordionItems = computed(() => {
  return categories.value.map(category => ({
    value: category.slug,
    label: category.name,
    productCount: category.productCount,
    image: `/categories-icons/${category.slug}.svg`,
    category
  }))
})

function getSubCategoryHref(categorySlug: string, subCategorySlug: string) {
  return buildCatalogPath(categorySlug, subCategorySlug)
}

function getCategoryHref(categorySlug: string) {
  return buildCatalogPath(categorySlug)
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

function isCategoryActive(categorySlug: string) {
  return filters.value.category === categorySlug
}

function isCategoryOnlyActive(categorySlug: string) {
  return filters.value.category === categorySlug
    && !filters.value.subcategory
}

function isSubCategoryActive(categorySlug: string, subCategorySlug: string) {
  return filters.value.category === categorySlug
    && filters.value.subcategory === subCategorySlug
}

function syncOpenedCategories() {
  const activeCategory = categories.value.find(category => isCategoryActive(category.slug))
  openedCategoryValues.value = activeCategory ? [activeCategory.slug] : []
}

async function navigateToSubCategory(categorySlug: string, subCategorySlug: string) {
  isOpen.value = false
  catalogStore.selectSubcategory(categorySlug, subCategorySlug)
}

async function navigateToCategory(categorySlug: string) {
  isOpen.value = false
  catalogStore.selectCategory(categorySlug)
}

onMounted(async () => {
  if (!isLoaded.value) {
    await categoriesStore.load()
  }

  syncOpenedCategories()
})

watch(
  () => [filters.value.category, filters.value.subcategory],
  () => {
    syncOpenedCategories()
  }
)

watch(
  isOpen,
  (value) => {
    if (value) {
      syncOpenedCategories()
    }
  }
)
</script>

<template>
  <UModal
    v-model:open="isOpen"
    fullscreen
    title="Категории"
    description="Выберите раздел каталога"
    :ui="{
      content: 'h-screen max-h-screen rounded-none',
      body: 'flex min-h-0 flex-1 flex-col overflow-hidden p-0'
    }"
  >
    <template #body>
      <div class="flex min-h-0 flex-1 flex-col bg-neutral-50">
        <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <UAccordion
            v-model="openedCategoryValues"
            type="multiple"
            :items="accordionItems"
            :unmount-on-hide="false"
            :ui="{
              item: 'rounded-xl mb-2 border border-default bg-default overflow-hidden shadow-sm',
              header: 'm-0',
              trigger: 'w-full px-4 py-4',
              body: 'px-3 pb-3 pt-1'
            }"
          >
            <template #default="{ item }">
              <div class="flex min-w-0 items-center gap-3 text-left">
                <div
                  class="flex size-11 shrink-0 items-center justify-center rounded-2xl transition"
                  :class="isCategoryActive(item.category.slug) ? 'bg-primary/12' : 'bg-elevated/70'"
                >
                  <img
                    :src="item.image"
                    :alt="item.label"
                    class="size-7 object-contain"
                    loading="lazy"
                  >
                </div>

                <div class="min-w-0 flex-1">
                  <p
                    class="truncate text-sm font-semibold"
                    :class="isCategoryActive(item.category.slug) ? 'text-primary' : 'text-highlighted'"
                  >
                    {{ item.label }}
                  </p>
                  <p class="mt-0.5 text-xs text-muted">
                    {{ item.productCount }} товаров
                  </p>
                </div>
              </div>
            </template>

            <template #body="{ item }">
              <div class="flex flex-col gap-2">
                <NuxtLink
                  :to="getCategoryRoute(item.category.slug)"
                  class="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition"
                  :class="isCategoryOnlyActive(item.category.slug)
                    ? 'bg-primary/8 text-primary'
                    : 'bg-elevated/40 hover:bg-elevated/70'"
                  @click.prevent="navigateToCategory(item.category.slug)"
                >
                  <span class="min-w-0 break-words text-sm font-medium text-highlighted">
                    Смотреть все
                  </span>

                  <UBadge
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    class="shrink-0"
                  >
                    {{ item.productCount }}
                  </UBadge>
                </NuxtLink>

                <NuxtLink
                  v-for="subCategory in item.category.subCategories"
                  :key="subCategory.id"
                  :to="getSubCategoryRoute(item.category.slug, subCategory.slug)"
                  class="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition"
                  :class="isSubCategoryActive(item.category.slug, subCategory.slug)
                    ? 'bg-primary/8 text-primary'
                    : 'bg-elevated/40 hover:bg-elevated/70'"
                  @click.prevent="navigateToSubCategory(item.category.slug, subCategory.slug)"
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
            </template>
          </UAccordion>
        </div>
      </div>
    </template>
  </UModal>
</template>
