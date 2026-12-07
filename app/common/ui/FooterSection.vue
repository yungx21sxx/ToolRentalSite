<script setup lang="ts">
import type { CatalogInitCategoryResponse } from '#shared/types/client/response/categories-init.response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { useSiteStore } from '~/common/stores/site'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'

const MAX_VISIBLE_CATEGORIES = 3
const MAX_VISIBLE_SUBCATEGORIES = 3

const primaryPhone = {
  value: '+7 (989) 200-51-53',
  href: 'tel:+79892005153'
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

const legalLinks = computed(() => [
  { label: 'Политика конфиденциальности', to: '/privacy-policy' },
  { label: 'Пользовательское соглашение', to: '/terms-of-service' },
  catalogMode.value === 'sale'
    ? { label: 'Условия покупки', to: '/shop/purchase-rules' }
    : { label: 'Правила аренды', to: '/rental-rules' }
])

const { isMobile } = useDevice()
const currentYear = new Date().getFullYear()
const siteStore = useSiteStore()
const { mode, rentCategories, saleCategories } = storeToRefs(siteStore)
const expandedCategories = ref<Record<string, boolean>>({})
const showAllCategories = ref(false)
const hasLoadError = ref(false)

const catalogMode = computed(() => mode.value === 'sale' ? 'sale' : 'rent')
const categories = computed(() => {
  return catalogMode.value === 'sale' ? saleCategories.value : rentCategories.value
})

const visibleCategories = computed(() => {
  return showAllCategories.value ? categories.value : categories.value.slice(0, MAX_VISIBLE_CATEGORIES)
})

const accordionItems = computed(() => {
  return categories.value.map(category => ({
    label: category.name,
    value: category.id,
    category
  }))
})

try {
  await siteStore.load()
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

function categorySubCategories(category: CatalogInitCategoryResponse) {
  return category.subCategories.filter(subCategory => subCategory.productCount[catalogMode.value] > 0)
}

function getVisibleSubCategories(category: CatalogInitCategoryResponse) {
  const subCategories = categorySubCategories(category)

  return isExpanded(category.id)
    ? subCategories
    : subCategories.slice(0, MAX_VISIBLE_SUBCATEGORIES)
}

function catalogPath(categorySlug: string, subcategorySlug?: string) {
  return buildCatalogPath(categorySlug, subcategorySlug, catalogMode.value)
}
</script>

<template>
  <footer class="mt-10 border-t border-slate-200 bg-zinc-50 text-slate-700">
    <UContainer>
      <div class="grid gap-9 py-10 sm:py-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
        <div>
          <NuxtLink
            to="/"
            aria-label="Duck Прокат — на главную"
            class="inline-flex items-baseline gap-1 rounded-sm text-2xl tracking-tight text-slate-900 outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <span class="font-bold text-primary">Duck</span>
            <span class="font-light text-slate-500">/</span>
            <span class="font-medium">Прокат</span>
          </NuxtLink>
          <p class="mt-4 max-w-64 text-sm leading-6 text-slate-500">
            Инструмент и оборудование для ремонта, стройки и ухода за садом.
          </p>
          <NuxtLink
            :to="catalogMode === 'sale' ? '/shop/purchase-rules' : '/rental-rules'"
            class="mt-4 inline-flex items-center gap-2 rounded-sm text-sm text-slate-700 outline-none transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            {{ catalogMode === 'sale' ? 'Как купить' : 'Как арендовать' }}
            <UIcon name="i-lucide-arrow-up-right" class="size-4 text-slate-500" />
          </NuxtLink>
        </div>

        <div>
          <h2 class="text-xs font-medium uppercase tracking-widest text-primary-600">
            На связи
          </h2>
          <a
            :href="primaryPhone.href"
            class="mt-4 inline-flex rounded-sm text-xl font-semibold tracking-tight text-slate-900 outline-none transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-400 sm:text-2xl"
          >
            {{ primaryPhone.value }}
          </a>
          <p class="mt-2 text-sm text-slate-500">
            Позвоните или напишите в мессенджер
          </p>
          <div class="mt-5 flex flex-wrap gap-2">
            <a
              v-for="messenger in messengerLinks"
              :key="messenger.title"
              :href="messenger.href"
              class="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 outline-none transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <img
                v-if="messenger.image"
                :src="messenger.image"
                alt=""
                class="size-4 object-contain"
                loading="lazy"
              >
              <UIcon
                v-else-if="messenger.icon"
                :name="messenger.icon"
                class="size-4"
              />
              {{ messenger.title }}
            </a>
          </div>
        </div>

        <div>
          <h2 class="text-xs font-medium uppercase tracking-widest text-primary-600">
            Где забрать инструмент
          </h2>
          <div class="mt-4 space-y-4">
            <div
              v-for="point in pickupPoints"
              :key="point.city"
              class="flex items-start gap-3"
            >
              <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <UIcon name="i-lucide-map-pin" class="size-4" />
              </span>
              <div>
                <p class="text-xs leading-5 text-slate-500">
                  {{ point.city }}
                </p>
                <p class="text-sm font-medium leading-6 text-slate-900">
                  {{ point.address }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <nav aria-label="Каталог в подвале сайта" class="border-t border-slate-200 py-8 sm:py-10">
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
          <h2 class="text-xs font-medium uppercase tracking-widest text-primary-600">
            Каталог инструмента
          </h2>
          <NuxtLink
            :to="buildCatalogPath(null, null, catalogMode)"
            class="inline-flex min-h-9 items-center gap-2 rounded-sm text-sm font-medium text-primary-600 outline-none transition-colors hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            Весь каталог
            <UIcon name="i-lucide-arrow-up-right" class="size-4 text-slate-500" />
          </NuxtLink>
        </div>

        <p v-if="hasLoadError || !categories.length" class="text-sm text-slate-500">
          Все инструменты и оборудование — в каталоге.
        </p>

        <UAccordion
          v-else-if="isMobile"
          type="multiple"
          :items="accordionItems"
          :ui="{
            item: 'border-slate-200 last:border-b-0',
            trigger: 'gap-3 py-4 text-sm font-medium text-slate-900 hover:text-primary-600 data-[state=open]:text-primary-600 hover:no-underline focus-visible:ring-2 focus-visible:ring-primary-400',
            trailingIcon: 'text-slate-500 group-data-[state=open]:text-primary-600',
            body: 'pt-0 pb-4'
          }"
        >
          <template #body="{ item }">
            <NuxtLink
              :to="catalogPath(item.category.slug)"
              class="mb-2 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-primary-50 px-3 py-2.5 text-sm font-medium text-primary-700 outline-none transition-colors hover:bg-primary-100 focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              Все в категории
              <UIcon name="i-lucide-arrow-up-right" class="size-4 shrink-0 text-slate-500" />
            </NuxtLink>
            <ul class="space-y-1">
              <li
                v-for="subCategory in categorySubCategories(item.category)"
                :key="subCategory.id"
              >
                <NuxtLink
                  :to="catalogPath(item.category.slug, subCategory.slug)"
                  class="flex min-h-11 items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-sm text-slate-500 outline-none transition-colors hover:bg-slate-100 hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  <span>{{ subCategory.name }}</span>
                  <span class="shrink-0 text-xs tabular-nums text-slate-500">
                    {{ subCategory.productCount[catalogMode] }}
                  </span>
                </NuxtLink>
              </li>
            </ul>
          </template>
        </UAccordion>

        <template v-else>
          <div id="footer-categories" class="grid grid-cols-3 gap-x-8 gap-y-8 lg:gap-x-12">
            <section
              v-for="category in visibleCategories"
              :key="category.id"
              class="min-w-0"
            >
              <h3>
                <NuxtLink
                  :to="catalogPath(category.slug)"
                  class="group inline-flex items-start gap-2 rounded-sm text-sm font-semibold leading-6 text-primary-600 outline-none transition-colors hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  {{ category.name }}
                  <UIcon name="i-lucide-arrow-up-right" class="mt-1 size-4 shrink-0 text-slate-400 transition-colors group-hover:text-primary-600" />
                </NuxtLink>
              </h3>

              <ul :id="`footer-subcategories-${category.id}`" class="mt-3 space-y-1">
                <li
                  v-for="subCategory in getVisibleSubCategories(category)"
                  :key="subCategory.id"
                >
                  <NuxtLink
                    :to="catalogPath(category.slug, subCategory.slug)"
                    class="group flex items-center justify-between gap-4 rounded-sm py-1.5 text-sm leading-5 text-slate-500 outline-none transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-400"
                  >
                    <span>{{ subCategory.name }}</span>
                    <span class="shrink-0 text-xs tabular-nums text-slate-500 transition-colors group-hover:text-primary-600">
                      {{ subCategory.productCount[catalogMode] }}
                    </span>
                  </NuxtLink>
                </li>
              </ul>

              <button
                v-if="categorySubCategories(category).length > MAX_VISIBLE_SUBCATEGORIES"
                type="button"
                :aria-expanded="isExpanded(category.id)"
                :aria-controls="`footer-subcategories-${category.id}`"
                class="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm text-xs font-medium text-primary-600 outline-none transition-colors hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-400"
                @click="toggleCategory(category.id)"
              >
                {{ isExpanded(category.id) ? 'Свернуть' : `Показать ещё ${categorySubCategories(category).length - MAX_VISIBLE_SUBCATEGORIES}` }}
                <UIcon
                  :name="isExpanded(category.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                  class="size-3.5 text-slate-500"
                />
              </button>
            </section>
          </div>

          <button
            v-if="categories.length > MAX_VISIBLE_CATEGORIES"
            type="button"
            :aria-expanded="showAllCategories"
            aria-controls="footer-categories"
            class="mt-7 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 text-sm text-primary-700 outline-none transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-400"
            @click="showAllCategories = !showAllCategories"
          >
            {{ showAllCategories ? 'Свернуть категории' : `Ещё категории · ${categories.length - MAX_VISIBLE_CATEGORIES}` }}
            <UIcon
              :name="showAllCategories ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              class="size-4 text-slate-500"
            />
          </button>
        </template>
      </nav>

      <div class="border-t border-slate-200 py-6 sm:py-7">
        <div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <p class="shrink-0 text-xs text-slate-500">
            © {{ currentYear }} Duck Прокат
          </p>
          <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-6">
            <NuxtLink
              v-for="link in legalLinks"
              :key="link.to"
              :to="link.to"
              class="w-fit rounded-sm text-xs leading-5 text-slate-500 outline-none transition-colors hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              {{ link.label }}
            </NuxtLink>
          </div>
        </div>
        <p class="mt-5 max-w-3xl text-xs leading-5 text-slate-500">
          Информация на сайте носит справочный характер и не является публичной офертой.
        </p>
      </div>
    </UContainer>
  </footer>
</template>
