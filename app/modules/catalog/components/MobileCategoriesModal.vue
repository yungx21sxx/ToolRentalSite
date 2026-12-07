<script lang="ts" setup>
import type { CatalogNavCategory, CatalogNavSubcategory } from '../utils/catalog-view'

import { computed, ref, watch } from 'vue'

import CatalogSubcategoryLink from './CatalogSubcategoryLink.vue'

const props = defineProps<{
  categories: CatalogNavCategory[]
  loading: boolean
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const openedCategoryValues = ref<string[]>([])
const searchQuery = ref('')

const accordionItems = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()
  const items: Array<{
    value: string
    label: string
    productCount: number
    image: string
    active: boolean
    categoryOnlyActive: boolean
    to: CatalogNavCategory['to']
    subCategories: CatalogNavSubcategory[]
  }> = []

  for (const category of props.categories) {
    const isCategoryMatch = category.name.toLowerCase().includes(query)
    const matchingSubCategories = category.subCategories.filter(subCategory =>
      subCategory.name.toLowerCase().includes(query)
    )
    const isMatch = !query || isCategoryMatch || matchingSubCategories.length > 0

    if (!isMatch) {
      continue
    }

    items.push({
      value: category.slug,
      label: category.name,
      productCount: category.productCount,
      image: category.iconSrc,
      active: category.active,
      categoryOnlyActive: category.categoryOnlyActive,
      to: category.to,
      subCategories: query && !isCategoryMatch ? matchingSubCategories : category.subCategories
    })
  }

  return items
})

function syncOpenedCategories() {
  const activeCategory = props.categories.find(category => category.active)
  openedCategoryValues.value = activeCategory ? [activeCategory.slug] : []
}

function closeModal() {
  isOpen.value = false
}

watch(() => props.categories, () => {
  if (!searchQuery.value.trim()) {
    syncOpenedCategories()
  }
})

watch(isOpen, (value) => {
  if (value) {
    syncOpenedCategories()
  } else {
    searchQuery.value = ''
  }
})

watch(searchQuery, (nextQuery) => {
  if (nextQuery.trim()) {
    openedCategoryValues.value = accordionItems.value.map(item => item.value)
    return
  }

  syncOpenedCategories()
})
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
            size="md"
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
          <div v-if="loading" class="flex justify-center py-12">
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
                <img
                  :src="item.image"
                  :alt="item.label"
                  class="size-7 object-contain"
                  loading="lazy"
                >

                <div class="min-w-0 flex-1">
                  <p
                    class="truncate text-sm font-semibold"
                    :class="item.active ? 'text-primary' : 'text-highlighted'"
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
                <CatalogSubcategoryLink
                  :to="item.to"
                  :active="item.categoryOnlyActive"
                  label="Смотреть все"
                  :count="item.productCount"
                  variant="drawer"
                  @click="closeModal"
                />

                <CatalogSubcategoryLink
                  v-for="subCategory in item.subCategories"
                  :key="subCategory.id"
                  :to="subCategory.to"
                  :active="subCategory.active"
                  :label="subCategory.name"
                  :count="subCategory.productCount"
                  variant="drawer"
                  @click="closeModal"
                />
              </div>
            </template>
          </UAccordion>
        </div>
      </div>
    </template>
  </UDrawer>
</template>
