<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { navigateTo, onBeforeRouteUpdate, useRoute } from '#app'
import { seedCategories } from '#shared/config/seedCategories'

import { DEFAULT_OG_IMAGE, SITE_URL, withSiteUrl } from '#shared/config/seo'
import { useRentalPointStore } from '~/common/stores/rental-point'
import DesktopCatagoriesSidebar from '~/modules/catalog/components/DesktopCatagoriesSidebar.vue'
import MobileCategoriesModal from '~/modules/catalog/components/MobileCategoriesModal.vue'
import ProductsList from '~/modules/catalog/components/ProductsList.vue'
import { useCatalogStore } from '~/modules/catalog/stores/catalog'
import {
  buildCatalogFiltersFromRoute,
  buildCatalogPageFromRoute,
  buildCatalogPath,
  buildCatalogRentalPointIdFromRoute,
  buildCatalogRouteQueryFromFilters
} from '~/modules/catalog/utils/catalog-dto'
import CatalogHeader from './CatalogHeader.vue'

const route = useRoute()
const catalogStore = useCatalogStore()
const rentalPointStore = useRentalPointStore()
const isMobileCategoriesOpen = ref(false)
const isApplyingRouteState = ref(false)
const isCatalogMounted = ref(false)

function isCatalogRoutePath(path: string) {
  return path === '/catalog' || path.startsWith('/catalog/')
}

const categorySlug = computed(() => {
  return typeof route.params.categorySlug === 'string' ? route.params.categorySlug : null
})

const subcategorySlug = computed(() => {
  return typeof route.params.subcategorySlug === 'string' ? route.params.subcategorySlug : null
})

const matchedCategory = computed(() => {
  if (!categorySlug.value) {
    return null
  }

  return seedCategories.find(category => category.slug === categorySlug.value) ?? null
})

const matchedSubcategory = computed(() => {
  if (!subcategorySlug.value) {
    return null
  }

  return matchedCategory.value?.subCategories.find(
    subCategory => subCategory.slug === subcategorySlug.value
  ) ?? null
})

const visibleSubcategories = computed(() => {
  if (!matchedCategory.value) {
    return []
  }

  const categoryWithCounts = catalogStore.categories.find(category => category.slug === matchedCategory.value?.slug)

  return [...(categoryWithCounts?.subCategories ?? [])]
    .sort((left, right) => {
      if (right.productCount !== left.productCount) {
        return right.productCount - left.productCount
      }

      return left.name.localeCompare(right.name, 'ru')
    })
})

const seoTargetName = computed(() => {
  return matchedSubcategory.value?.name ?? matchedCategory.value?.name ?? 'строительный инструмент'
})

const canonicalUrl = computed(() => withSiteUrl(route.path))

const seoTitle = computed(() => {
  if (matchedSubcategory.value) {
    return `${seoTargetName.value} в аренду в Краснодаре`
  }

  if (matchedCategory.value) {
    return `${seoTargetName.value} в аренду в Краснодаре`
  }

  return 'Каталог аренды строительного инструмента в Краснодаре'
})

const seoDescription = computed(() => {
  if (matchedSubcategory.value) {
    return `${matchedSubcategory.value.name} в аренду в Краснодаре на выгодных условиях. Актуальные цены, онлайн-бронирование и удобная выдача инструмента в DuckПрокат.`
  }

  if (matchedCategory.value) {
    return `${matchedCategory.value.name} в аренду в Краснодаре. Выберите подходящее оборудование, забронируйте онлайн и получите инструмент в DuckПрокат без лишних сложностей.`
  }

  return 'Прокат строительного инструмента и оборудования в Краснодаре. Удобный каталог, онлайн-бронирование и выгодные условия аренды в DuckПрокат.'
})

const breadcrumbItems = computed(() => {
  const items = [
    {
      '@type': 'ListItem' as const,
      'position': 1,
      'name': 'Главная',
      'item': SITE_URL
    },
    {
      '@type': 'ListItem' as const,
      'position': 2,
      'name': 'Каталог',
      'item': withSiteUrl('/catalog')
    }
  ]

  if (matchedCategory.value) {
    items.push({
      '@type': 'ListItem' as const,
      'position': items.length + 1,
      'name': matchedCategory.value.name,
      'item': withSiteUrl(`/catalog/${matchedCategory.value.slug}`)
    })
  }

  if (matchedSubcategory.value && matchedCategory.value) {
    items.push({
      '@type': 'ListItem' as const,
      'position': items.length + 1,
      'name': matchedSubcategory.value.name,
      'item': withSiteUrl(`/catalog/${matchedCategory.value.slug}/${matchedSubcategory.value.slug}`)
    })
  }

  return items
})

useSeoMeta({
  title: () => seoTitle.value,
  description: () => seoDescription.value,
  ogTitle: () => seoTitle.value,
  ogDescription: () => seoDescription.value,
  ogImage: () => DEFAULT_OG_IMAGE,
  ogUrl: () => canonicalUrl.value,
  twitterTitle: () => seoTitle.value,
  twitterDescription: () => seoDescription.value,
  twitterImage: () => DEFAULT_OG_IMAGE,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: () => canonicalUrl.value
    }
  ]
})

useSchemaOrg([
  defineWebPage({
    '@type': 'CollectionPage',
    '@id': () => `${canonicalUrl.value}#webpage`,
    'url': () => canonicalUrl.value,
    'name': () => seoTitle.value,
    'description': () => seoDescription.value,
    'isPartOf': {
      '@id': `${SITE_URL}#website`
    }
  }),
  defineBreadcrumb({
    '@id': () => `${canonicalUrl.value}#breadcrumb`,
    'itemListElement': () => breadcrumbItems.value
  })
])

function buildCatalogStateFromRoute(targetRoute: typeof route) {
  const routeFilters = buildCatalogFiltersFromRoute(targetRoute.query, {
    categorySlug: typeof targetRoute.params.categorySlug === 'string' ? targetRoute.params.categorySlug : undefined,
    subcategorySlug: typeof targetRoute.params.subcategorySlug === 'string' ? targetRoute.params.subcategorySlug : undefined
  })

  return {
    filters: routeFilters,
    page: 1,
    rentalPointId: buildCatalogRentalPointIdFromRoute(targetRoute.query)
  }
}

function isSameRouteDrivenCatalogState(targetRoute: typeof route) {
  const routeState = buildCatalogStateFromRoute(targetRoute)

  return catalogStore.filters.category === routeState.filters.category
    && catalogStore.filters.orderType === routeState.filters.orderType
    && catalogStore.filters.subcategory === routeState.filters.subcategory
    && catalogStore.filters.startDate === routeState.filters.startDate
    && catalogStore.filters.endDate === routeState.filters.endDate
    && catalogStore.filters.sortBy === routeState.filters.sortBy
    && catalogStore.rentalPointId === routeState.rentalPointId
}

function syncRouteToCatalogStore(targetRoute: typeof route) {
  if (!isCatalogRoutePath(targetRoute.path)) {
    return
  }

  isApplyingRouteState.value = true
  catalogStore.applyRouteState(buildCatalogStateFromRoute(targetRoute))
  isApplyingRouteState.value = false
}

await useAsyncData('catalog-initial-categories', async () => {
  if (!isCatalogRoutePath(route.path)) {
    return false
  }

  if (!catalogStore.isLoaded || !isSameRouteDrivenCatalogState(route)) {
    syncRouteToCatalogStore(route)
  }

  await catalogStore.loadCategories()
  return true
}, {
  getCachedData: (key, nuxtApp) => {
    return nuxtApp.isHydrating ? nuxtApp.payload.data[key] : undefined
  }
})

onMounted(async () => {
  if (!isCatalogRoutePath(route.path)) {
    return
  }

  const isCatalogAlreadyInitialized = catalogStore.isLoaded && isSameRouteDrivenCatalogState(route)

  if (!isCatalogAlreadyInitialized) {
    syncRouteToCatalogStore(route)
  }

  isCatalogMounted.value = true

  await catalogStore.load()
})

onBeforeRouteUpdate((to) => {
  if (!isCatalogRoutePath(to.path)) {
    return
  }

  syncRouteToCatalogStore(to as typeof route)
})

watch(
  () => catalogStore.rentalPointId,
  (rentalPointId) => {
    rentalPointStore.setSelectedRentalPoint(rentalPointId)
  },
  {
    immediate: true
  }
)

watch(
  () => [
    catalogStore.filters.category,
    catalogStore.filters.orderType,
    catalogStore.filters.subcategory,
    catalogStore.filters.startDate,
    catalogStore.filters.endDate,
    catalogStore.filters.sortBy,
    catalogStore.page,
    catalogStore.rentalPointId
  ],
  async () => {
    if (!import.meta.client || !isCatalogMounted.value || isApplyingRouteState.value) {
      return
    }

    const desiredPath = buildCatalogPath(
      catalogStore.filters.category,
      catalogStore.filters.subcategory
    )
    const desiredQuery = buildCatalogRouteQueryFromFilters(
      catalogStore.filters,
      undefined,
      catalogStore.rentalPointId
    )
    const currentRouteQuery = buildCatalogRouteQueryFromFilters(
      buildCatalogFiltersFromRoute(route.query, {
        categorySlug: typeof route.params.categorySlug === 'string' ? route.params.categorySlug : undefined,
        subcategorySlug: typeof route.params.subcategorySlug === 'string' ? route.params.subcategorySlug : undefined
      }),
      buildCatalogPageFromRoute(route.query),
      buildCatalogRentalPointIdFromRoute(route.query)
    )

    const isSameRouteState = route.path === desiredPath
      && currentRouteQuery.rentalPointId === desiredQuery.rentalPointId
      && currentRouteQuery.orderType === desiredQuery.orderType
      && currentRouteQuery.startDate === desiredQuery.startDate
      && currentRouteQuery.endDate === desiredQuery.endDate
      && currentRouteQuery.sortBy === desiredQuery.sortBy
      && currentRouteQuery.page === desiredQuery.page

    if (!isSameRouteState) {
      await navigateTo({
        path: desiredPath,
        query: desiredQuery
      })
    }

    await catalogStore.load()
  },
  {
    flush: 'post'
  }
)
</script>

<template>
  <div>
    <CatalogHeader />
    <section class="bg-neutral-50 py-6 sm:py-6">
      <UContainer class="space-y-6">
        <div class="xl:hidden">
          <UButton
            size="lg"
            icon="i-lucide-layout-grid"
            class="w-full justify-center rounded-full"
            @click="isMobileCategoriesOpen = true"
          >
            Выбрать категорию
          </UButton>
        </div>

        <div class="flex items-start gap-6">
          <DesktopCatagoriesSidebar />

          <div class="min-w-0 flex-1 flex flex-col gap-4">
            <div
              v-if="matchedCategory && visibleSubcategories.length > 0"
              class="pb-2"
            >
              <div class="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                <div
                  v-for="sub in visibleSubcategories"
                  :key="sub.slug"
                  class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors"
                  :class="matchedSubcategory?.slug === sub.slug
                    ? 'border-primary bg-primary/8 text-primary'
                    : 'border-default bg-white text-highlighted hover:border-primary/30 hover:text-primary'"
                  :aria-current="matchedSubcategory?.slug === sub.slug ? 'page' : undefined"
                  @click="catalogStore.selectSubcategory(matchedCategory.slug, sub.slug)"
                >
                  <span>{{ sub.name }}</span>
                  <span
                    class="rounded-full px-2 py-0.5 text-xs"
                    :class="matchedSubcategory?.slug === sub.slug ? 'bg-primary/12 text-primary' : 'bg-elevated text-muted'"
                  >
                    {{ sub.productCount }}
                  </span>
                </div>
              </div>
            </div>

            <ProductsList />
          </div>
        </div>
      </UContainer>

      <MobileCategoriesModal v-model:open="isMobileCategoriesOpen" />
    </section>
  </div>
</template>
