<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, buildCatalogRouteQueryFromFilters } from '../utils/catalog-dto'

const isOpen = defineModel<boolean>('open', {
  default: false
})

const catalogStore = useCatalogStore()
const { categories, isCategoriesLoading, filters, rentalPointId } = storeToRefs(catalogStore)
const openedCategoryValues = ref<string[]>([])
const searchQuery = ref('')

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

const accordionItems = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()

  return orderedCategories.value
    .map((category) => {
      // Ищем совпадения в названии категории или её подкатегориях
      const isCategoryMatch = category.name.toLowerCase().includes(query)
      const matchingSubCategories = category.subCategories.filter(sub =>
        sub.name.toLowerCase().includes(query)
      )

      // Если есть запрос и он совпал с категорией или подкатегорией - оставляем
      const isMatch = !query || isCategoryMatch || matchingSubCategories.length > 0

      return {
        value: category.slug,
        label: category.name,
        productCount: category.productCount,
        image: `/categories-icons/${category.slug}.svg`,
        category: {
          ...category,
          // Если ищем по подкатегориям, показываем только совпавшие (если сама категория не совпала)
          subCategories: (query && !isCategoryMatch) ? matchingSubCategories : category.subCategories
        },
        isMatch
      }
    })
    .filter(item => item.isMatch)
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

watch(
  () => [categories.value, filters.value.category, filters.value.subcategory],
  () => {
    syncOpenedCategories()
  },
  { immediate: true }
)

watch(
  isOpen,
  (value) => {
    if (value) {
      syncOpenedCategories()
    } else {
      // Очищаем поиск при закрытии модалки
      searchQuery.value = ''
    }
  }
)

watch(
  searchQuery,
  (newQuery) => {
    // Если ввели запрос, автоматически раскрываем все найденные категории
    if (newQuery.trim()) {
      openedCategoryValues.value = accordionItems.value.map(item => item.value)
    } else {
      syncOpenedCategories()
    }
  }
)
</script>

<template>
  <UDrawer
    v-model:open="isOpen"
    title="Категории"
    description="Выберите раздел каталога"
    :ui="{
      content: 'flex h-[92dvh] max-h-[92dvh] flex-col',
      body: 'flex min-h-0 flex-1 flex-col overflow-hidden p-0'
    }"
  >
    <template #body>
      <div class="flex min-h-0 flex-1 flex-col">
        <div class="border-b border-default bg-white py-3">
          <UInput
            v-model="searchQuery"
            icon="i-lucide-search"
            placeholder="Поиск по категориям..."
            variant="outline"
            size="lg"
            class="w-full"
            :ui="{ trailing: 'pointer-events-auto' }"
          >
            <template
              v-if="searchQuery"
              #trailing
            >
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-x"
                size="sm"
                class="pointer-events-auto rounded-full"
                @click="searchQuery = ''"
              />
            </template>
          </UInput>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto py-4">
          <div v-if="isCategoriesLoading" class="flex justify-center py-12">
            <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" aria-label="Загрузка категорий" />
          </div>
          <div
            v-else-if="accordionItems.length === 0"
            class="flex flex-col items-center justify-center py-12 text-center"
          >
            <UIcon
              name="i-lucide-search-x"
              class="size-12 text-muted/30"
            />
            <p class="mt-4 text-sm font-medium text-highlighted">
              {{ searchQuery ? 'Ничего не найдено' : 'Нет доступных категорий' }}
            </p>
            <p class="mt-1 text-sm text-muted">
              {{ searchQuery ? 'Попробуйте изменить запрос' : 'Выберите другой пункт проката или доставку' }}
            </p>
          </div>

          <UAccordion
            v-else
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
  </UDrawer>
</template>
