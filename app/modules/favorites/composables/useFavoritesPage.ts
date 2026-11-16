import type { CatalogProductResponseItem } from '#shared/types/client/response/catalog.response'
import type { FavoritesResponse } from '#shared/types/client/response/favorites.response'
import type { ShopFavoritesResponse } from '#shared/types/client/response/shop-favorites.response'
import type { ShopSimilarProductItem } from '#shared/types/client/response/shop-product.response'

import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useCartStore } from '~/common/stores/cart'
import { useFavoritesStore } from '~/common/stores/favorites'
import { useShopFavoritesStore } from '~/common/stores/shop-favorites'
import { useSiteStore } from '~/common/stores/site'
import { formatDateRange } from '~/common/utils/dates'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

export async function useFavoritesPage() {
  const favoritesStore = useFavoritesStore()
  const shopFavoritesStore = useShopFavoritesStore()
  const cartStore = useCartStore()
  const siteStore = useSiteStore()
  const { mode } = storeToRefs(siteStore)
  const { endDate, orderType, startDate } = storeToRefs(cartStore)
  const { uuids } = storeToRefs(favoritesStore)
  const { slugs } = storeToRefs(shopFavoritesStore)
  const { selectedRentalPoint, selectedRentalPointId } = storeToRefs(siteStore)
  const isSale = computed(() => mode.value === 'sale')

  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)
  const missingProductIds = ref<string[]>([])
  const rentItems = ref<CatalogProductResponseItem[]>([])
  const saleItems = ref<ShopSimilarProductItem[]>([])

  const breadcrumbItems = computed(() => {
    if (isSale.value) {
      return [
        {
          label: 'Главная',
          to: '/',
          icon: 'i-lucide-house'
        },
        {
          label: 'Магазин',
          to: '/shop'
        },
        {
          label: 'Избранное',
          to: '/shop/favorites'
        }
      ]
    }

    return [
      {
        label: 'Главная',
        to: '/',
        icon: 'i-lucide-house'
      },
      {
        label: 'Избранное',
        to: '/favorites'
      }
    ]
  })

  const formattedDates = computed(() => {
    return formatDateRange({
      startDate: startDate.value ? new Date(startDate.value) : null,
      endDate: endDate.value ? new Date(endDate.value) : null,
      emptyLabel: 'Даты не выбраны'
    })
  })

  const savedIds = computed(() => isSale.value ? slugs.value : uuids.value)
  const catalogTo = computed(() => isSale.value ? '/shop' : '/catalog')

  useSeoMeta({
    title: () => isSale.value ? 'Избранное в магазине' : 'Избранные товары',
    description: () => isSale.value
      ? 'Список избранных товаров магазина DuckПрокат.'
      : 'Список избранных товаров DuckПрокат. Сохраняйте интересные инструменты и быстро возвращайтесь к ним позже.',
    ogTitle: () => isSale.value ? 'Избранное в магазине' : 'Избранные товары',
    ogDescription: () => isSale.value
      ? 'Список избранных товаров магазина DuckПрокат.'
      : 'Список избранных товаров DuckПрокат. Сохраняйте интересные инструменты и быстро возвращайтесь к ним позже.'
  })

  function buildProductLink(productId: string) {
    return {
      path: `/product/${productId}`,
      query: buildProductRouteQueryFromBookingQuery({
        orderType: orderType.value,
        amount: 1,
        startDate: startDate.value,
        endDate: endDate.value,
        rentalPointId: selectedRentalPointId.value
      })
    }
  }

  function removeMissingFavorites() {
    const remove = isSale.value
      ? shopFavoritesStore.remove
      : favoritesStore.remove

    for (const productId of missingProductIds.value) {
      remove(productId)
    }
  }

  async function loadRentFavorites() {
    if (uuids.value.length === 0) {
      rentItems.value = []
      missingProductIds.value = []
      errorMessage.value = null
      return
    }

    isLoading.value = true
    errorMessage.value = null

    try {
      const response = await apiFetch<FavoritesResponse>('/api/favorites', {
        method: 'POST',
        body: {
          uuids: uuids.value,
          startDate: startDate.value,
          endDate: endDate.value,
          rentalPointId: selectedRentalPointId.value
        }
      })

      rentItems.value = response.items
      missingProductIds.value = response.missingProductIds
    } catch (error) {
      errorMessage.value = error instanceof ApiError
        ? error.statusMessage
        : 'Не удалось загрузить избранное'
    } finally {
      isLoading.value = false
    }
  }

  async function loadSaleFavorites() {
    if (slugs.value.length === 0) {
      saleItems.value = []
      missingProductIds.value = []
      errorMessage.value = null
      return
    }

    isLoading.value = true
    errorMessage.value = null

    try {
      const response = await apiFetch<ShopFavoritesResponse>('/api/shop/favorites', {
        method: 'POST',
        body: {
          slugs: slugs.value
        }
      })

      saleItems.value = response.items
      missingProductIds.value = response.missingProductIds
    } catch (error) {
      errorMessage.value = error instanceof ApiError
        ? error.statusMessage
        : 'Не удалось загрузить избранное'
    } finally {
      isLoading.value = false
    }
  }

  if (isSale.value) {
    await loadSaleFavorites()
    watch(() => JSON.stringify(slugs.value), loadSaleFavorites)
  } else {
    await loadRentFavorites()
    watch(
      () => [
        JSON.stringify(uuids.value),
        startDate.value,
        endDate.value,
        selectedRentalPointId.value
      ],
      loadRentFavorites
    )
  }

  return {
    isSale,
    breadcrumbItems,
    formattedDates,
    selectedRentalPoint,
    savedIds,
    catalogTo,
    isLoading,
    errorMessage,
    missingProductIds,
    rentItems,
    saleItems,
    buildProductLink,
    removeMissingFavorites
  }
}
