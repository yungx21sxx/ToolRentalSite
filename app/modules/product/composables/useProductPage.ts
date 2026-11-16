import { computed, ref, watch } from 'vue'
import { createError, navigateTo, useRoute } from '#app'

import { ApiError } from '~/common/api/client'
import { useCartStore } from '~/common/stores/cart'
import { useSiteStore } from '~/common/stores/site'
import { useProductStore } from '../stores/product'
import {
  buildProductBookingQueryFromRoute,
  buildProductRouteQueryFromBookingQuery
} from '../utils/product-query'

export async function useProductPage() {
  const route = useRoute()
  const cartStore = useCartStore()
  const siteStore = useSiteStore()
  const productStore = useProductStore()

  const datesChangeInCartConfirmModal = ref(false)

  const datesChangeInCartConfirm = {
    title: 'Изменение дат',
    subtitle: 'Хотите ли вы изменить даты в корзине?',
    confirmText: 'Изменить',
    cancelText: 'Оставить',
    onConfirm: () => {
      cartStore.setDateRange({
        startDate: productStore.bookingQuery.startDate,
        endDate: productStore.bookingQuery.endDate
      })
    }
  }

  const productId = computed(() => {
    return String(route.params.uuid ?? '')
  })

  function findCartItem() {
    const product = productStore.item

    if (!product) {
      return null
    }

    return cartStore.items.find(item => item.uuid === product.id) ?? null
  }

  function syncProductBookingStateFromRoute() {
    const routeBookingQuery = buildProductBookingQueryFromRoute(route.query)
    const bookingOrderType = typeof route.query.orderType === 'string'
      ? routeBookingQuery.orderType
      : cartStore.orderType
    const rentalPointId = routeBookingQuery.rentalPointId ?? siteStore.selectedRentalPointId

    productStore.setBookingQuery({
      ...routeBookingQuery,
      orderType: bookingOrderType,
      startDate: routeBookingQuery.startDate ?? cartStore.startDate,
      endDate: routeBookingQuery.endDate ?? cartStore.endDate,
      rentalPointId
    })
    siteStore.setSelectedRentalPoint(rentalPointId)
  }

  async function loadProductOrThrow() {
    try {
      await productStore.load(productId.value)
    } catch (error) {
      if (error instanceof ApiError) {
        throw createError({
          statusCode: error.statusCode,
          statusMessage: error.statusMessage
        })
      }

      throw error
    }
  }

  function watchBookingQuery() {
    if (siteStore.mode === 'sale') {
      watch(productId, async () => {
        await loadProductOrThrow()
        await productStore.loadSimilar()
      })
      return
    }

    watch(() => productStore.bookingQuery, async (next, previous) => {
      if (!route.path.startsWith('/product/')) {
        return
      }

      const previousStartDate = previous?.startDate ?? null
      const previousEndDate = previous?.endDate ?? null
      const hasDateRangeChanged = next.startDate !== previousStartDate
        || next.endDate !== previousEndDate
      const isDateReset = hasDateRangeChanged
        && next.startDate === null
        && next.endDate === null

      siteStore.setSelectedRentalPoint(next.rentalPointId)

      await navigateTo({
        path: route.path,
        query: buildProductRouteQueryFromBookingQuery(next)
      })

      if (
        findCartItem()
        && hasDateRangeChanged
        && !isDateReset
        && (
          cartStore.startDate !== next.startDate
          || cartStore.endDate !== next.endDate
        )
      ) {
        datesChangeInCartConfirmModal.value = true
      }

      await loadProductOrThrow()
    })
  }

  if (siteStore.mode === 'sale') {
    await loadProductOrThrow()
    await productStore.loadSimilar()

    return {
      datesChangeInCartConfirmModal,
      datesChangeInCartConfirm,
      watchBookingQuery
    }
  }

  syncProductBookingStateFromRoute()
  await loadProductOrThrow()
  await productStore.loadSimilar()

  return {
    datesChangeInCartConfirmModal,
    datesChangeInCartConfirm,
    watchBookingQuery
  }
}
