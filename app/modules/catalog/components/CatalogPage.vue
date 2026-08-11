<script lang="ts" setup>
import { ref, watch } from 'vue'
import { navigateTo, onBeforeRouteUpdate, useRoute } from '#app'

import { useRentalPointStore } from '~/common/stores/rental-point'
import DesktopCatagoriesSidebar from '~/modules/catalog/components/DesktopCatagoriesSidebar.vue'
import MobileCategoriesModal from '~/modules/catalog/components/MobileCategoriesModal.vue'
import ProductsList from '~/modules/catalog/components/ProductsList.vue'
import { useCatalogStore } from '~/modules/catalog/stores/catalog'
import {
  buildCatalogFiltersFromRoute,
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

function buildCatalogStateFromRoute(targetRoute: typeof route) {
  const routeFilters = buildCatalogFiltersFromRoute(targetRoute.query, {
    categorySlug: typeof targetRoute.params.categorySlug === 'string' ? targetRoute.params.categorySlug : undefined,
    subcategorySlug: typeof targetRoute.params.subcategorySlug === 'string' ? targetRoute.params.subcategorySlug : undefined
  })

  return {
    filters: routeFilters,
    page: 1,
    rentalPointId: buildCatalogRentalPointIdFromRoute(targetRoute.query) ?? rentalPointStore.selectedRentalPointId
  }
}

function syncRouteToCatalogStore(targetRoute: typeof route) {
  isApplyingRouteState.value = true
  catalogStore.applyRouteState(buildCatalogStateFromRoute(targetRoute))
  isApplyingRouteState.value = false
}

syncRouteToCatalogStore(route)

onBeforeRouteUpdate((to) => {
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
    catalogStore.filters.subcategory,
    catalogStore.filters.startDate,
    catalogStore.filters.endDate,
    catalogStore.filters.sortBy,
    catalogStore.page,
    catalogStore.rentalPointId
  ],
  async () => {
    if (!import.meta.client || isApplyingRouteState.value) {
      return
    }

    const routeState = buildCatalogStateFromRoute(route)
    const desiredPath = buildCatalogPath(
      catalogStore.filters.category,
      catalogStore.filters.subcategory
    )
    const desiredQuery = buildCatalogRouteQueryFromFilters(
      catalogStore.filters,
      undefined,
      catalogStore.rentalPointId
    )

    const isSameRouteState = routeState.rentalPointId === catalogStore.rentalPointId
      && routeState.filters.startDate === catalogStore.filters.startDate
      && routeState.filters.endDate === catalogStore.filters.endDate
      && routeState.filters.sortBy === catalogStore.filters.sortBy

    if (!isSameRouteState) {
      await navigateTo({
        path: desiredPath,
        query: desiredQuery
      })
    }

    if (catalogStore.isCurrentStateLoaded) {
      return
    }

    await catalogStore.load()
  },
  {
    immediate: true,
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
            Категории
          </UButton>
        </div>

        <div class="flex items-start gap-6">
          <DesktopCatagoriesSidebar />

          <div class="min-w-0 flex-1">
            <ProductsList />
          </div>
        </div>
      </UContainer>

      <MobileCategoriesModal v-model:open="isMobileCategoriesOpen" />
    </section>
  </div>
</template>
