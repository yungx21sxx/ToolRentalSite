<script lang="ts" setup>
import type { SimilarProductsResponse } from '#shared/types/client/response/catalog.response'

import { storeToRefs } from 'pinia'
import { createError, navigateTo, useRoute } from '#app'

import { rentalPoints } from '#shared/config/rental-points'
import { ApiError, apiFetch } from '~/common/api/client'
import { useCartStore } from '~/common/stores/cart'
import { useRentalPointStore } from '~/common/stores/rental-point'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import ProductAdmin from '~/modules/product/components/ProductAdmin.vue'
import ProductBookingForm from '~/modules/product/components/ProductBookingForm.vue'
import ProductOverviewCard from '~/modules/product/components/ProductOverviewCard.vue'
import ProductPhotoGallery from '~/modules/product/components/ProductPhotoGallery.vue'
import ProductSimilarCarousel from '~/modules/product/components/ProductSimilarCarousel.vue'
import { useProductSeo } from '~/modules/product/composables/useProductSeo'
import { useProductStore } from '~/modules/product/stores/product'
import {
  buildProductBookingQueryFromRoute,
  buildProductRouteQueryFromBookingQuery
} from '~/modules/product/utils/product-query'

const route = useRoute()
const cartStore = useCartStore()
const rentalPointStore = useRentalPointStore()
const productStore = useProductStore()

const rentalPointOptions = computed(() => rentalPoints.map(point => ({
  label: point.label,
  value: point.id
})) ?? [])
const { bookingQuery, item: product } = storeToRefs(productStore)
const similarProducts = ref<SimilarProductsResponse>({
  items: [],
  totalCount: 0
})
const isSimilarProductsLoading = ref(false)

const productId = computed(() => {
  return String(route.params.uuid ?? '')
})

const datesChangeInCartConfirmModal = ref(false)

const datesChangeInCartConfirm = {
  title: 'Изменение дат',
  subtitle: 'Хотите ли вы изменить даты в корзине?',
  confirmText: 'Изменить',
  cancelText: 'Оставить',
  onConfirm: () => {
    cartStore.setDateRange({ startDate: bookingQuery.value.startDate, endDate: bookingQuery.value.endDate })
  }
}

const cartItem = computed(() => {
  if (!product.value) {
    return null
  }

  return cartStore.items.find(item => item.uuid === product.value?.id) ?? null
})

const shouldConfirmDateChange = computed(() => {
  if (cartStore.items.length === 0) {
    return false
  }

  return cartStore.startDate !== bookingQuery.value.startDate
    || cartStore.endDate !== bookingQuery.value.endDate
})

const {
  breadcrumbItems,
  productCategorySlug,
  productSubCategorySlug,
  applySeo
} = useProductSeo({
  product,
  routePath: computed(() => route.path)
})

applySeo()

async function updateBookingQuery(nextQuery: Partial<typeof bookingQuery.value>) {
  const hasStartDateUpdate = Object.hasOwn(nextQuery, 'startDate')
  const hasEndDateUpdate = Object.hasOwn(nextQuery, 'endDate')
  const previousStartDate = bookingQuery.value.startDate
  const previousEndDate = bookingQuery.value.endDate
  const nextStartDate = hasStartDateUpdate ? (nextQuery.startDate ?? null) : previousStartDate
  const nextEndDate = hasEndDateUpdate ? (nextQuery.endDate ?? null) : previousEndDate
  const hasDateRangeChanged = nextStartDate !== previousStartDate
    || nextEndDate !== previousEndDate
  const isDateReset = hasDateRangeChanged
    && nextStartDate === null
    && nextEndDate === null

  productStore.setBookingQuery(nextQuery)
  rentalPointStore.setSelectedRentalPoint(bookingQuery.value.rentalPointId)

  await navigateTo({
    path: route.path,
    query: buildProductRouteQueryFromBookingQuery(bookingQuery.value)
  })

  if (
    cartItem.value
    && hasDateRangeChanged
    && !isDateReset
    && (
      cartStore.startDate !== bookingQuery.value.startDate
      || cartStore.endDate !== bookingQuery.value.endDate
    )
  ) {
    datesChangeInCartConfirmModal.value = true
  }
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

async function loadSimilarProducts() {
  if (!product.value) {
    similarProducts.value = {
      items: [],
      totalCount: 0
    }
    return
  }

  isSimilarProductsLoading.value = true

  try {
    similarProducts.value = await apiFetch<SimilarProductsResponse>('/api/product/similar', {
      query: {
        productId: product.value.id,
        orderType: bookingQuery.value.orderType ?? undefined,
        startDate: bookingQuery.value.startDate ?? undefined,
        endDate: bookingQuery.value.endDate ?? undefined,
        rentalPointId: bookingQuery.value.orderType === 'self-pickup'
          ? bookingQuery.value.rentalPointId ?? undefined
          : undefined
      }
    })
  } catch {
    similarProducts.value = {
      items: [],
      totalCount: 0
    }
  } finally {
    isSimilarProductsLoading.value = false
  }
}

function syncProductBookingStateFromRoute() {
  const routeBookingQuery = buildProductBookingQueryFromRoute(route.query)
  const bookingOrderType = typeof route.query.orderType === 'string'
    ? routeBookingQuery.orderType
    : cartStore.orderType
  const bookingDates = {
    startDate: routeBookingQuery.startDate ?? cartStore.startDate,
    endDate: routeBookingQuery.endDate ?? cartStore.endDate
  }

  productStore.setBookingQuery({
    ...routeBookingQuery,
    orderType: bookingOrderType,
    ...bookingDates
  })
  rentalPointStore.setSelectedRentalPoint(routeBookingQuery.rentalPointId)
}

function addCurrentProductToCart() {
  if (!product.value) {
    return
  }

  cartStore.setDateRange({
    startDate: bookingQuery.value.startDate,
    endDate: bookingQuery.value.endDate
  })
  cartStore.setOrderType(bookingQuery.value.orderType)
  cartStore.upsertItem({
    uuid: product.value.id,
    amount: bookingQuery.value.amount
  })
}

function getSelectedRentalPointStock() {
  if (!product.value || !bookingQuery.value.rentalPointId) {
    return 0
  }

  return product.value.rentalPoints.find(
    rentalPoint => rentalPoint.rentalPointId === bookingQuery.value.rentalPointId
  )?.stockQuantity ?? 0
}

async function updateCurrentProductCartAmount(value: number | null | undefined) {
  if (!product.value) {
    return
  }

  const normalizedAmount = value && value > 0 ? Math.floor(value) : 1
  const selectedRentalPointStock = getSelectedRentalPointStock()
  const amount = selectedRentalPointStock > 0
    ? Math.min(normalizedAmount, selectedRentalPointStock)
    : 1

  cartStore.upsertItem({
    uuid: product.value.id,
    amount
  })

  await updateBookingQuery({ amount })
}

function removeCurrentProductFromCart() {
  if (!product.value) {
    return
  }

  cartStore.removeItem(product.value.id)
}

syncProductBookingStateFromRoute()
await loadProductOrThrow()
await loadSimilarProducts()

watch(() => productStore.bookingQuery, loadProductOrThrow)
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />
      <ProductAdmin />

      <div
        v-if="product"
        class="space-y-6"
      >
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div class="space-y-6">
            <ProductPhotoGallery
              :product-name="product.name"
              :cover-photo="product.photo"
              :photos="product.photos"
            />
            <ProductOverviewCard :product="product" />

            <div class="rounded-3xl border border-default bg-default p-5 sm:p-6">
              <div class="space-y-2">
                <h2 class="text-xl font-semibold text-highlighted">
                  Описание
                </h2>
                <p class="text-sm text-muted">
                  Основная информация по инструменту и условиям аренды.
                </p>
              </div>

              <div
                v-if="product.descriptionHTML"
                class="prose prose-sm mt-5 max-w-none text-highlighted prose-p:text-highlighted prose-li:text-highlighted"
                v-html="product.descriptionHTML"
              />

              <p
                v-else
                class="mt-5 text-sm leading-6 text-muted"
              >
                Описание для этого товара пока не заполнено.
              </p>
            </div>
          </div>

          <aside class="xl:sticky xl:top-32 xl:self-start">
            <ProductBookingForm
              :product-id="product.id"
              :booking-query="bookingQuery"
              :rental-point-options="rentalPointOptions"
              :rental-points="product.rentalPoints"
              :rental-days="product.rentalDays"
              :total-price="product.totalPrice"
              :is-available="product.isAvailable"
              :is-in-cart="Boolean(cartItem)"
              :cart-amount="cartItem?.amount ?? bookingQuery.amount"
              :should-confirm-date-change="shouldConfirmDateChange"
              @change="updateBookingQuery"
              @add-to-cart="addCurrentProductToCart"
              @update-cart-amount="updateCurrentProductCartAmount"
              @remove-from-cart="removeCurrentProductFromCart"
            />
          </aside>
        </div>

        <div v-if="isSimilarProductsLoading">
          <div class="mb-5 space-y-2">
            <div class="h-7 w-48 animate-pulse rounded-xl bg-elevated/60" />
            <div class="h-4 w-64 animate-pulse rounded-xl bg-elevated/50" />
          </div>

          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="index in 3"
              :key="index"
              class="overflow-hidden rounded-xl border border-default bg-default"
            >
              <div class="h-[150px] animate-pulse bg-elevated/60" />
              <div class="space-y-3 p-4">
                <div class="h-6 w-3/4 animate-pulse rounded-lg bg-elevated/50" />
                <div class="h-4 w-1/2 animate-pulse rounded-lg bg-elevated/40" />
                <div class="h-5 w-2/3 animate-pulse rounded-lg bg-elevated/50" />
              </div>
            </div>
          </div>
        </div>
        <ClientOnly>
          <ProductSimilarCarousel
            v-if="similarProducts.items.length"
            :items="similarProducts.items"
            :total-count="similarProducts.totalCount"
            :category-slug="productCategorySlug"
            :subcategory-slug="productSubCategorySlug"
            :booking-query="bookingQuery"
          />
        </ClientOnly>
      </div>
    </UContainer>
    <ConfirmOperationModal v-model:open="datesChangeInCartConfirmModal" :operation="datesChangeInCartConfirm" />
  </section>
</template>
