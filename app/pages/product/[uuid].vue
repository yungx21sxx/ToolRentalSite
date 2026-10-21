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

async function updateCurrentProductCartAmount(value: number | null | undefined) {
  if (!product.value) {
    return
  }

  const normalizedAmount = value && value > 0 ? Math.floor(value) : 1
  const amount = normalizedAmount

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

const { isMobile } = useDevice()

function hasMeaningfulDescription(value: string | null | undefined) {
  if (!value) {
    return false
  }

  if (/<(?:img|video|iframe|table|pre|code)\b/i.test(value)) {
    return true
  }

  const normalizedText = value
    .replace(/&nbsp;/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:p|div|span)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, '')

  return normalizedText.length > 0
}

const hasProductDescription = computed(() => {
  return hasMeaningfulDescription(product.value?.descriptionHTML)
})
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
            <ProductBookingForm
              v-if="isMobile"
              :product-id="product.id"
              :booking-query="bookingQuery"
              :rental-point-options="rentalPointOptions"
              :rental-points="product.rentalPoints"
              :rental-days="product.rentalDays"
              :daily-price="product.dailyPrice"
              :deposit="product.deposit"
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
                v-if="hasProductDescription"
                class="product-description-content mt-5"
                v-html="product.descriptionHTML"
              />

              <UAlert
                v-else
                class="mt-4"
                title="Описание для этого товара пока не заполнено."
                color="neutral"
                variant="outline"
              />
            </div>
          </div>

          <aside class="xl:sticky xl:top-32 xl:self-start">
            <ProductBookingForm
              v-if="!isMobile"
              :product-id="product.id"
              :booking-query="bookingQuery"
              :rental-point-options="rentalPointOptions"
              :rental-points="product.rentalPoints"
              :rental-days="product.rentalDays"
              :daily-price="product.dailyPrice"
              :deposit="product.deposit"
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

<style>
.product-description-content {
  color: rgb(var(--ui-text-highlighted));
  font-size: 0.95rem;
  line-height: 1.7;
}

.product-description-content > *:first-child {
  margin-top: 0;
}

.product-description-content > *:last-child {
  margin-bottom: 0;
}

.product-description-content h1,
.product-description-content h2,
.product-description-content h3,
.product-description-content h4 {
  color: rgb(var(--ui-text-highlighted));
  font-weight: 700;
  line-height: 1.25;
  margin: 1.25em 0 0.6em;
}

.product-description-content h1 {
  font-size: 1.5rem;
}

.product-description-content h2 {
  font-size: 1.25rem;
}

.product-description-content h3,
.product-description-content h4 {
  font-size: 1.125rem;
}

.product-description-content p,
.product-description-content ul,
.product-description-content ol,
.product-description-content blockquote {
  margin: 0.85em 0;
}

.product-description-content ul,
.product-description-content ol {
  padding-left: 1.35rem;
}

.product-description-content ul {
  list-style: disc;
}

.product-description-content ol {
  list-style: decimal;
}

.product-description-content li + li {
  margin-top: 0.35rem;
}

.product-description-content strong {
  color: rgb(var(--ui-text-highlighted));
  font-weight: 600;
}

.product-description-content a {
  color: rgb(var(--ui-color-primary-500));
  text-decoration: underline;
  text-underline-offset: 0.18em;
}

.product-description-content blockquote {
  border-left: 3px solid rgb(var(--ui-color-primary-500) / 0.2);
  color: rgb(var(--ui-text-muted));
  padding-left: 1rem;
}

.product-description-content hr {
  border: 0;
  border-top: 1px solid rgb(var(--ui-border));
  margin: 1.25rem 0;
}

.product-description-content img {
  border-radius: 1rem;
  display: block;
  height: auto;
  margin: 1rem 0;
  max-width: 100%;
}
</style>
