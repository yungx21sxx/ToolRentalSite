<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useDevice } from '#imports'
import { DEFAULT_OG_IMAGE, SITE_URL } from '#shared/config/seo'

import { useCategoriesStore } from '../common/stores/categories'

const categoriesStore = useCategoriesStore()
const { items: categories, isLoading } = storeToRefs(categoriesStore)
const searchQuery = ref('')
const openedCategoryValues = ref<string[]>([])
const { isMobile } = useDevice()

const breadcrumbItems = [
  {
    label: 'Главная',
    to: '/',
    icon: 'i-lucide-house'
  },
  {
    label: 'Категории',
    to: '/categories'
  }
]

const normalizedSearchQuery = computed(() => searchQuery.value.trim().toLocaleLowerCase())

const filteredCategories = computed(() => {
  if (!normalizedSearchQuery.value) {
    return categories.value
  }

  return categories.value
    .map((category) => {
      const categoryMatches = category.name.toLocaleLowerCase().includes(normalizedSearchQuery.value)
      const matchedSubCategories = category.subCategories.filter(subCategory =>
        subCategory.name.toLocaleLowerCase().includes(normalizedSearchQuery.value)
      )

      if (!categoryMatches && matchedSubCategories.length === 0) {
        return null
      }

      return {
        ...category,
        subCategories: categoryMatches ? category.subCategories : matchedSubCategories
      }
    })
    .filter(category => category !== null)
})

const mobileAccordionItems = computed(() => {
  return filteredCategories.value.map(category => ({
    value: category.slug,
    label: category.name,
    productCount: category.productCount,
    category
  }))
})

watch(
  () => [normalizedSearchQuery.value, mobileAccordionItems.value] as const,
  ([query, items]) => {
    openedCategoryValues.value = query
      ? items.map(item => item.value)
      : []
  },
  {
    immediate: true
  }
)

await categoriesStore.load()

const pageTitle = 'Каталог категорий строительного инструмента'
const pageDescription = 'Все категории и подкатегории инструмента в аренду: строительная техника, электроинструменты, садовое оборудование, компрессоры, лестницы и многое другое.'
const canonicalUrl = `${SITE_URL}/categories`

useSeoMeta({
  title: pageTitle,
  description: pageDescription,
  ogTitle: pageTitle,
  ogDescription: pageDescription,
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: canonicalUrl,
  twitterTitle: pageTitle,
  twitterDescription: pageDescription,
  twitterImage: DEFAULT_OG_IMAGE,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: canonicalUrl
    }
  ]
})

useSchemaOrg([
  defineWebPage({
    '@type': 'CollectionPage',
    '@id': `${canonicalUrl}#webpage`,
    'url': canonicalUrl,
    'name': pageTitle,
    'description': pageDescription,
    'isPartOf': {
      '@id': `${SITE_URL}#website`
    }
  }),
  defineBreadcrumb({
    '@id': `${canonicalUrl}#breadcrumb`,
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Главная',
        'item': SITE_URL
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Категории',
        'item': canonicalUrl
      }
    ]
  })
])
</script>

<template>
  <section>
    <div class="bg-white border-b border-default mb-6 py-6">
      <UContainer>
        <UBreadcrumb
          :items="breadcrumbItems"
          color="neutral"
        />

        <div class="space-y-3">
          <div class="space-y-2">
            <h1 class="text-3xl font-semibold text-highlighted sm:text-4xl mt-4 md:mt-6">
              Все категории и подкатегории
            </h1>
            <p class="max-w-3xl text-sm text-muted sm:text-base mt-3">
              Выберите нужное направление и перейдите к товарам по конкретной категории или подкатегории.
            </p>
          </div>
        </div>

        <div class="flex flex-col gap-3 sm:flex-row sm:items-center mt-4 md:mt-6">
          <UInput
            v-model="searchQuery"
            icon="i-lucide-search"
            size="lg"
            placeholder="Поиск по категориям и подкатегориям"
            class="w-full"
          />

          <UButton
            v-if="searchQuery"
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            class="shrink-0"
            @click="searchQuery = ''"
          >
            Сбросить
          </UButton>
        </div>
      </UContainer>
    </div>

    <UContainer class="space-y-8 lg:space-y-10">
      <div
        v-if="filteredCategories.length && isMobile"
        class="space-y-3 md:hidden"
      >
        <UAccordion
          v-model="openedCategoryValues"
          type="multiple"
          :items="mobileAccordionItems"
          :unmount-on-hide="false"
          :ui="{
            item: 'rounded-3xl mb-2 border border-default bg-default overflow-hidden',
            header: 'm-0',
            trigger: 'w-full px-4 py-4',
            body: 'px-4 pb-4 pt-1'
          }"
        >
          <template #default="{ item }">
            <div class="flex min-w-0 items-start gap-3 text-left">
              <div class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                <img
                  :src="`/categories-icons/${item.category.slug}.svg`"
                  :alt="item.label"
                  class="size-8 object-contain"
                  loading="lazy"
                >
              </div>

              <div class="min-w-0 flex-1 space-y-1">
                <p class="break-words text-base font-semibold text-highlighted">
                  {{ item.label }}
                </p>
                <p class="text-xs text-muted">
                  Подкатегорий: {{ item.category.subCategories.length }}
                </p>
              </div>
            </div>
          </template>

          <template #body="{ item }">
            <div class="space-y-3">
              <NuxtLink
                :to="`/catalog/${item.category.slug}`"
                class="ml-2 block text-sm font-medium text-primary transition hover:text-primary/80"
              >
                Смотреть все
              </NuxtLink>

              <div class="flex flex-wrap gap-2">
                <NuxtLink
                  v-for="subCategory in item.category.subCategories"
                  :key="subCategory.id"
                  :to="`/catalog/${item.category.slug}/${subCategory.slug}`"
                  class="group inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-default bg-default px-3 py-2 text-sm transition hover:border-primary/40 hover:bg-primary/5"
                >
                  <span class="min-w-0 break-words text-left leading-5 text-highlighted transition group-hover:text-primary">
                    {{ subCategory.name }}
                  </span>

                  <UBadge
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    class="shrink-0 rounded-full"
                  >
                    {{ subCategory.productCount }}
                  </UBadge>
                </NuxtLink>
              </div>
            </div>
          </template>
        </UAccordion>
      </div>

      <div
        v-if="filteredCategories.length"
        class="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3"
      >
        <section
          v-for="category in filteredCategories"
          :key="category.id"
          class="rounded-3xl border border-default bg-default p-5 sm:p-6"
        >
          <div class="flex flex-col gap-4 border-b border-default pb-4">
            <div class="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
              <div class="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 sm:size-16">
                <img
                  :src="`/categories-icons/${category.slug}.svg`"
                  :alt="category.name"
                  class="size-8 object-contain sm:size-10"
                  loading="lazy"
                >
              </div>

              <div class="min-w-0 space-y-1">
                <NuxtLink
                  :to="`/catalog/${category.slug}`"
                  class="block break-words text-base font-semibold text-highlighted transition hover:text-primary sm:text-lg"
                >
                  {{ category.name }}
                </NuxtLink>
                <p class="text-xs text-muted sm:text-sm">
                  Подкатегорий: {{ category.subCategories.length }}
                </p>
              </div>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <NuxtLink
              v-for="subCategory in category.subCategories"
              :key="subCategory.id"
              :to="`/catalog/${category.slug}/${subCategory.slug}`"
              class="group inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-default bg-default px-3 py-2 text-sm transition hover:border-primary/40 hover:bg-primary/5"
            >
              <span class="min-w-0 break-words text-left leading-5 text-highlighted transition group-hover:text-primary">
                {{ subCategory.name }}
              </span>

              <UBadge
                color="neutral"
                variant="subtle"
                size="sm"
                class="shrink-0 rounded-full"
              >
                {{ subCategory.productCount }}
              </UBadge>
            </NuxtLink>
          </div>
        </section>
      </div>

      <div
        v-if="!isLoading && !filteredCategories.length"
        class="rounded-3xl border border-dashed border-default bg-elevated/30 p-8 text-center"
      >
        <p class="text-base font-medium text-highlighted">
          Ничего не найдено
        </p>
        <p class="mt-2 text-sm text-muted">
          Попробуйте изменить запрос или очистить поиск.
        </p>
      </div>
    </UContainer>
  </section>
</template>
