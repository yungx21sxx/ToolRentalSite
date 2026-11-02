import { onMounted, ref, watch } from 'vue'
import { navigateTo, onBeforeRouteUpdate, useRoute } from '#app'

import { useRentalPointStore } from '~/common/stores/rental-point'
import { useCatalogStore } from '../stores/catalog'
import {
  buildCatalogFiltersFromRoute,
  buildCatalogPageFromRoute,
  buildCatalogPath,
  buildCatalogRentalPointIdFromRoute,
  buildCatalogRouteQueryFromFilters
} from '../utils/catalog-dto'

export function useCatalogRouteSync() {
  const route = useRoute()
  const catalogStore = useCatalogStore()
  const rentalPointStore = useRentalPointStore()
  const isApplyingRouteState = ref(false)
  const isCatalogMounted = ref(false)

  function isCatalogRoutePath(path: string) {
    return path === '/catalog' || path.startsWith('/catalog/')
  }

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

  const pending = useAsyncData('catalog-initial-categories', async () => {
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

  return pending
}
