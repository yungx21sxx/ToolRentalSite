<script setup lang="ts">
import type { CatalogInitCategoryResponse } from '#shared/types/client/response/categories-init.response'

import { storeToRefs } from 'pinia'
import { ref } from 'vue'

import { useCategoriesStore } from '~/common/stores/categories'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'

const MAX_VISIBLE_SUBCATEGORIES = 5

const categoriesStore = useCategoriesStore()
const { items: categories } = storeToRefs(categoriesStore)
const expandedCategories = ref<Record<string, boolean>>({})
const hasLoadError = ref(false)

try {
  await categoriesStore.load()
} catch {
  hasLoadError.value = true
}

function isExpanded(categoryId: string) {
  return Boolean(expandedCategories.value[categoryId])
}

function toggleCategory(categoryId: string) {
  expandedCategories.value = {
    ...expandedCategories.value,
    [categoryId]: !expandedCategories.value[categoryId]
  }
}

function getVisibleSubCategories(category: CatalogInitCategoryResponse) {
  if (isExpanded(category.id)) {
    return category.subCategories
  }

  return category.subCategories.slice(0, MAX_VISIBLE_SUBCATEGORIES)
}

function shouldShowToggle(category: CatalogInitCategoryResponse) {
  return category.subCategories.length > MAX_VISIBLE_SUBCATEGORIES
}
</script>

<template>
  <footer class="mt-10 bg-default border-t border-default">
    <UContainer class="py-10 sm:py-12">
      <div class="space-y-10">
        <div
          v-if="hasLoadError"
          class="py-2"
        >
          <NuxtLink
            to="/catalog"
            class="text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            Перейти в каталог
          </NuxtLink>
        </div>

        <div
          v-else
          class="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3"
        >
          <section
            v-for="category in categories"
            :key="category.id"
            class="min-w-0"
          >
            <NuxtLink
              :to="buildCatalogPath(category.slug)"
              class="text-base font-semibold text-highlighted transition-colors hover:text-primary"
            >
              {{ category.name }}
            </NuxtLink>

            <ul class="mt-4 space-y-2">
              <li
                v-for="subCategory in getVisibleSubCategories(category)"
                :key="subCategory.id"
              >
                <NuxtLink
                  :to="buildCatalogPath(category.slug, subCategory.slug)"
                  class="flex items-center justify-between gap-3 py-1 text-sm text-muted transition-colors hover:text-highlighted"
                >
                  <span>{{ subCategory.name }}</span>
                  <span class="shrink-0 text-xs text-dimmed">
                    {{ subCategory.productCount }}
                  </span>
                </NuxtLink>
              </li>
            </ul>

            <UButton
              v-if="shouldShowToggle(category)"
              color="neutral"
              variant="ghost"
              size="sm"
              class="mt-3 -ms-3 px-3"
              @click="toggleCategory(category.id)"
            >
              {{ isExpanded(category.id) ? 'Свернуть' : 'Смотреть еще' }}
            </UButton>
          </section>
        </div>

        <div class="space-y-4 pt-2 text-sm text-muted">
          <div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
            <p class="text-sm text-muted">
              © 2026 Прокат инструмента
            </p>

            <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <NuxtLink
                to="/privacy-policy"
                class="transition-colors hover:text-highlighted"
              >
                Политика конфиденциальности
              </NuxtLink>
              <NuxtLink
                to="/terms-of-service"
                class="transition-colors hover:text-highlighted"
              >
                Пользовательское соглашение
              </NuxtLink>
              <NuxtLink
                to="/rental-rules"
                class="transition-colors hover:text-highlighted"
              >
                Правила аренды
              </NuxtLink>
            </div>
          </div>

          <p class="max-w-3xl text-xs leading-5 text-dimmed">
            Информация, размещенная на сайте, носит исключительно информационный характер и не является публичной офертой.
          </p>
        </div>
      </div>
    </UContainer>
  </footer>
</template>
