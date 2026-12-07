<script lang="ts" setup>
import type { CatalogFilters as CatalogFilterValues } from '~/modules/catalog/types/catalog-filters'

import { defineBreadcrumb, defineWebPage } from '@unhead/schema-org/vue'
import { computed, ref } from 'vue'
import { navigateTo, useAsyncData, useRoute } from '#app'

import { SITE_URL } from '#shared/config/seo'
import { useSiteStore } from '~/common/stores/site'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogRouteQueryFromFilters, buildCatalogStateFromRoute } from '../utils/catalog-dto'
import { buildCatalogSeo } from '../utils/catalog-seo'
import {
  buildCatalogBreadcrumbs,
  buildCatalogCategoryNav,
  buildCatalogModeLink,
  buildCatalogPageTitle,
  buildCatalogSubcategoryChips
} from '../utils/catalog-view'
import CatalogFilters from './CatalogFilters.vue'
import CatalogHeader from './CatalogHeader.vue'
import CatalogSubcategoryChips from './CatalogSubcategoryChips.vue'
import DesktopCategoriesSidebar from './DesktopCategoriesSidebar.vue'
import MobileCategoriesModal from './MobileCategoriesModal.vue'
import ProductsList from './ProductsList.vue'

const route = useRoute()
const catalogStore = useCatalogStore()
const siteStore = useSiteStore()
const isMobileCategoriesOpen = ref(false)

function applyRoute() {
  catalogStore.applyRouteState(buildCatalogStateFromRoute(route.path, route.query, {
    categorySlug: route.params.categorySlug,
    subcategorySlug: route.params.subcategorySlug
  }))
}

function syncSiteRentalPoint() {
  if (catalogStore.mode === 'sale') {
    return
  }

  siteStore.setSelectedRentalPoint(catalogStore.rentalPointId)
}

if (catalogStore.initializedPath !== route.path) {
  applyRoute()
  syncSiteRentalPoint()
}

const catalogPending = useAsyncData(() => `catalog:${route.path}`, async () => {
  if (catalogStore.initializedPath === route.path) {
    return true
  }

  applyRoute()
  await Promise.all([
    catalogStore.loadProducts(),
    catalogStore.loadCategories()
  ])
  catalogStore.initializedPath = route.path
  return true
}, {
  getCachedData: (key, nuxtApp) => {
    if (nuxtApp.isHydrating || catalogStore.initializedPath === route.path) {
      return nuxtApp.payload.data[key]
    }
  }
})

const catalogSeo = computed(() => buildCatalogSeo({
  path: route.path,
  categorySlug: typeof route.params.categorySlug === 'string' ? route.params.categorySlug : null,
  subcategorySlug: typeof route.params.subcategorySlug === 'string' ? route.params.subcategorySlug : null,
  categories: siteStore.categories
}))

useSeoMeta({
  title: () => catalogSeo.value.title,
  description: () => catalogSeo.value.description,
  ogTitle: () => catalogSeo.value.title,
  ogDescription: () => catalogSeo.value.description,
  ogImage: () => catalogSeo.value.ogImage,
  ogUrl: () => catalogSeo.value.canonicalUrl,
  twitterTitle: () => catalogSeo.value.title,
  twitterDescription: () => catalogSeo.value.description,
  twitterImage: () => catalogSeo.value.ogImage,
  twitterCard: 'summary_large_image'
})

useHead({
  link: [
    {
      rel: 'canonical',
      href: () => catalogSeo.value.canonicalUrl
    }
  ]
})

useSchemaOrg(computed(() => [
  defineWebPage({
    '@type': 'CollectionPage',
    '@id': `${catalogSeo.value.canonicalUrl}#webpage`,
    'url': catalogSeo.value.canonicalUrl,
    'name': catalogSeo.value.title,
    'description': catalogSeo.value.description,
    'isPartOf': {
      '@id': `${SITE_URL}#website`
    }
  }),
  defineBreadcrumb({
    '@id': `${catalogSeo.value.canonicalUrl}#breadcrumb`,
    'itemListElement': catalogSeo.value.breadcrumbItems.map(item => ({
      '@type': 'ListItem' as const,
      'position': item.position,
      'name': item.name,
      'item': item.item
    }))
  })
]))

const pageTitle = computed(() => {
  return buildCatalogPageTitle(catalogStore.categories, siteStore.categories, catalogStore.filters)
})

const breadcrumbItems = computed(() => {
  return buildCatalogBreadcrumbs(
    catalogStore.categories,
    siteStore.categories,
    catalogStore.filters,
    catalogStore.rentalPointId,
    catalogStore.mode
  )
})

const categoryNav = computed(() => {
  return buildCatalogCategoryNav(
    catalogStore.categories,
    catalogStore.filters,
    catalogStore.rentalPointId,
    catalogStore.mode
  )
})

const subcategoryChips = computed(() => {
  return buildCatalogSubcategoryChips(
    catalogStore.categories,
    catalogStore.filters,
    catalogStore.rentalPointId,
    catalogStore.mode
  )
})

const rentTo = computed(() => buildCatalogModeLink('rent', catalogStore.filters, catalogStore.rentalPointId))
const saleTo = computed(() => buildCatalogModeLink('sale', catalogStore.filters, catalogStore.rentalPointId))

const productQuery = computed(() => {
  return buildCatalogRouteQueryFromFilters(
    catalogStore.filters,
    1,
    catalogStore.rentalPointId,
    catalogStore.mode
  )
})

const isPanelHidden = computed(() => {
  return !catalogStore.isCategoriesLoaded || (catalogStore.isLoading && !catalogStore.isLoadingMore)
})

async function writeCatalogQuery() {
  await navigateTo({
    path: route.path,
    query: buildCatalogRouteQueryFromFilters(
      catalogStore.filters,
      1,
      catalogStore.rentalPointId,
      catalogStore.mode
    )
  }, {
    replace: true
  })
}

async function onUpdateFilters(nextFilters: Partial<CatalogFilterValues>) {
  catalogStore.updateFilters(nextFilters)
  await writeCatalogQuery()
  await catalogStore.load()
}

async function onUpdateRentalPoint(nextRentalPointId: string | null) {
  catalogStore.updateRentalPoint(nextRentalPointId)
  syncSiteRentalPoint()
  await writeCatalogQuery()
  await catalogStore.load()
}

async function onResetFilters() {
  catalogStore.updateFilters({
    orderType: 'self-pickup',
    startDate: null,
    endDate: null,
    sortBy: 'default'
  })
  catalogStore.updateRentalPoint(null)
  syncSiteRentalPoint()
  await writeCatalogQuery()
  await catalogStore.load()
}

function onLoadMore() {
  catalogStore.loadMore()
}

await catalogPending
</script>

<template>
  <div>
    <CatalogHeader
      :title="pageTitle"
      :mode="catalogStore.mode"
      :total="catalogStore.total"
      :breadcrumbs="breadcrumbItems"
    >
      <CatalogFilters
        :mode="catalogStore.mode"
        :filters="catalogStore.filters"
        :rental-point-id="catalogStore.rentalPointId"
        :rental-point-options="siteStore.rentalPointOptions"
        :rent-to="rentTo"
        :sale-to="saleTo"
        @update-filters="onUpdateFilters"
        @update-rental-point="onUpdateRentalPoint"
        @reset-filters="onResetFilters"
      />
    </CatalogHeader>
    <section class="py-6 sm:py-6">
      <UContainer class="space-y-6">
        <div class="xl:hidden">
          <UButton
            size="md"
            icon="i-lucide-layout-grid"
            class="w-full justify-center rounded-full"
            @click="isMobileCategoriesOpen = true"
          >
            Выбрать категорию
          </UButton>
        </div>

        <div
          class="flex items-start gap-6 transition-opacity duration-300 ease-out"
          :class="isPanelHidden ? 'pointer-events-none opacity-0' : 'opacity-100'"
        >
          <DesktopCategoriesSidebar
            :categories="categoryNav"
            :loading="catalogStore.isCategoriesLoading"
          />

          <div class="min-w-0 flex-1 flex flex-col gap-4">
            <CatalogSubcategoryChips
              :key="catalogStore.filters.category ?? 'all'"
              :chips="subcategoryChips"
            />

            <ProductsList
              :items="catalogStore.items"
              :mode="catalogStore.mode"
              :is-empty="catalogStore.isEmpty"
              :is-loaded="catalogStore.isLoaded"
              :is-loading="catalogStore.isLoading"
              :is-loading-more="catalogStore.isLoadingMore"
              :has-more="catalogStore.hasMore"
              :product-query="productQuery"
              @load-more="onLoadMore"
            />
          </div>
        </div>
      </UContainer>

      <MobileCategoriesModal
        v-model:open="isMobileCategoriesOpen"
        :categories="categoryNav"
        :loading="catalogStore.isCategoriesLoading"
      />
    </section>
  </div>
</template>
