<script setup lang="ts">
import type { CatalogInitCategoryResponse } from '#shared/types/client/response/categories-init.response'

import { storeToRefs } from 'pinia'
import { ref } from 'vue'

import { useCategoriesStore } from '~/common/stores/categories'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'

const MAX_VISIBLE_SUBCATEGORIES = 5

interface FooterMessengerLink {
  label: string
  href: string
  icon?: string
  image?: string
}

const primaryPhone = {
  label: 'Основной телефон',
  value: '+7 (989) 200-51-53',
  href: 'tel:+79892005153',
  icon: 'i-lucide-phone'
} as const

const messengerLinks = [
  { title: 'MAX', image: '/max_logo.png', href: 'https://max.ru/u/f9LHodD0cOKYUrRwfnAEVq7L8Sngcwtjjl9LNnPhkvGGbeptS-lkLEvMlzw' },
  { title: 'Telegram', icon: 'i-simple-icons-telegram', href: 'https://t.me/DuckPROkat' },
  { title: 'WhatsApp', icon: 'i-simple-icons-whatsapp', href: 'https://wa.me/qr/DSC5IEGCXJ6QG1' }
]

const pickupPoints = [
  {
    city: 'Станица Новотитаровская',
    address: 'Широкая улица, 23/1А'
  },
  {
    city: 'Посёлок Южный',
    address: 'Северная улица, 16Д'
  }
] as const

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
        <div class="grid gap-6 border-b border-default pb-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div class="space-y-4">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Контакты
              </p>

              <div class="mt-2 flex items-center gap-2.5">
                <UIcon
                  :name="primaryPhone.icon"
                  class="size-4 shrink-0 text-primary"
                />

                <div class="flex min-w-0 flex-col gap-0.5">
                  <p class="text-[13px] text-muted/80">
                    {{ primaryPhone.label }}
                  </p>

                  <a
                    :href="primaryPhone.href"
                    class="text-lg font-semibold tracking-[-0.02em] text-highlighted transition-colors hover:text-primary sm:text-xl"
                  >
                    {{ primaryPhone.value }}
                  </a>
                </div>
              </div>
            </div>

            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Мессенджеры
              </p>

              <div class="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                <a
                  v-for="messenger in messengerLinks"
                  :key="messenger.title"
                  :href="messenger.href"
                  class="inline-flex items-center gap-2 text-[13px] font-medium text-highlighted transition-colors hover:text-primary"
                >
                  <img
                    v-if="messenger.image"
                    :src="messenger.image"
                    :alt="messenger.title"
                    class="size-3.5 object-contain"
                  >

                  <UIcon
                    v-else-if="messenger.icon"
                    :name="messenger.icon"
                    class="size-3.5"
                  />

                  <span>{{ messenger.title }}</span>
                </a>
              </div>
            </div>
          </div>

          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Точки выдачи
            </p>

            <div class="mt-2 grid gap-3 sm:grid-cols-2">
              <div
                v-for="point in pickupPoints"
                :key="point.city"
                class="space-y-1"
              >
                <p class="text-[13px] text-muted/80">
                  {{ point.city }}
                </p>
                <p class="text-sm font-semibold leading-6 text-highlighted">
                  {{ point.address }}
                </p>
              </div>
            </div>
          </div>
        </div>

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
          class="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-4"
        >
          <section
            v-for="category in categories"
            :key="category.id"
            class="min-w-0"
          >
            <NuxtLink
              :to="buildCatalogPath(category.slug)"
              class="text-base font-semibold text-primary transition-colors hover:text-primary"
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
              © 2026 Duck Прокат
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
