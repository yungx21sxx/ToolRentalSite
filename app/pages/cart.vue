<script lang="ts" setup>
import type { CartResponse, CartResponseItem, CartResponseSummary } from '#shared/types/client/response/cart.response'

import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useCartStore } from '~/common/stores/cart'
import { useRentalPointStore } from '~/common/stores/rental-point'
import CartAlerts from '~/modules/cart/components/CartAlerts.vue'
import CartControls from '~/modules/cart/components/CartControls.vue'
import CartEmptyState from '~/modules/cart/components/CartEmptyState.vue'
import CartItemCard from '~/modules/cart/components/CartItemCard.vue'
import CartSkeleton from '~/modules/cart/components/CartSkeleton.vue'
import CartSummaryCard from '~/modules/cart/components/CartSummaryCard.vue'

const cartStore = useCartStore()
const rentalPointStore = useRentalPointStore()

const { endDate, items: storedItems, orderType, startDate } = storeToRefs(cartStore)
const { rentalPointOptions, selectedRentalPoint, selectedRentalPointId } = storeToRefs(rentalPointStore)

const isHydrated = ref(false)
const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const missingProductIds = ref<string[]>([])
const cartItems = ref<CartResponseItem[]>([])
const summary = ref<CartResponseSummary>({
  totalAmount: 0,
  totalPrice: 0,
  totalDeposit: 0,
  rentalDays: 1
})

const breadcrumbItems = [
  {
    label: 'Главная',
    to: '/',
    icon: 'i-lucide-house'
  },
  {
    label: 'Корзина',
    to: '/cart'
  }
]

useSeoMeta({
  title: 'Корзина аренды',
  description: 'Корзина аренды DuckПрокат. Проверьте выбранные товары, даты проката, пункт выдачи и стоимость заказа перед оформлением.',
  ogTitle: 'Корзина аренды',
  ogDescription: 'Корзина аренды DuckПрокат. Проверьте выбранные товары, даты проката, пункт выдачи и стоимость заказа перед оформлением.'
})

const hasUnavailableItems = computed(() => {
  return cartItems.value.some(item => !item.isAvailable)
})

const isSelfPickup = computed(() => {
  return orderType.value === 'self-pickup'
})

const canCheckout = computed(() => {
  return cartItems.value.length > 0
    && !hasUnavailableItems.value
    && Boolean(startDate.value && endDate.value && (isSelfPickup.value ? selectedRentalPointId.value : true))
})

function getEmptySummary(): CartResponseSummary {
  return {
    totalAmount: 0,
    totalPrice: 0,
    totalDeposit: 0,
    rentalDays: 1
  }
}

function updateItemAmount(uuid: string, value: number | null | undefined) {
  const item = cartItems.value.find(cartItem => cartItem.id === uuid)
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1
  const amount = item && item.availableQuantity > 0
    ? Math.min(normalizedValue, item.availableQuantity)
    : 1

  cartStore.upsertItem({
    uuid,
    amount
  })
}

function removeItem(uuid: string) {
  cartStore.removeItem(uuid)
}

function clearMissingItems() {
  for (const productId of missingProductIds.value) {
    cartStore.removeItem(productId)
  }
}

function clearCart() {
  cartStore.clear()
  cartItems.value = []
  summary.value = getEmptySummary()
  missingProductIds.value = []
  errorMessage.value = null
}

async function loadCart() {
  if (!isHydrated.value) {
    return
  }

  if (storedItems.value.length === 0) {
    cartItems.value = []
    summary.value = getEmptySummary()
    missingProductIds.value = []
    errorMessage.value = null
    return
  }

  isLoading.value = true
  errorMessage.value = null

  try {
    const response = await apiFetch<CartResponse>('/api/cart/items', {
      method: 'POST',
      body: {
        items: storedItems.value,
        orderType: orderType.value,
        startDate: startDate.value,
        endDate: endDate.value,
        rentalPointId: selectedRentalPointId.value
      }
    })

    cartItems.value = response.items
    summary.value = response.summary
    missingProductIds.value = response.missingProductIds
    if (response.items.some(item => !item.isAvailable)) {
      const notification = useNotificationStore()
      notification.error(
        isSelfPickup.value
          ? 'Некоторые товары не доступны в данном пунке выдачи'
          : 'Некоторые товары не доступны для выбранных дат доставки'
      )
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить корзину'
  } finally {
    isLoading.value = false
  }
}

function updateDateRange(value: { startDate: string | null, endDate: string | null }) {
  cartStore.setDateRange(value)
}

function updateOrderType(value: 'delivery' | 'self-pickup') {
  cartStore.setOrderType(value)
}

function updateRentalPoint(value: string | null) {
  rentalPointStore.setSelectedRentalPoint(value)
}

onMounted(() => {
  isHydrated.value = true
})

watch(
  () => [
    isHydrated.value,
    orderType.value,
    selectedRentalPointId.value,
    startDate.value,
    endDate.value,
    JSON.stringify(storedItems.value)
  ],
  async ([hydrated]) => {
    if (!hydrated) {
      return
    }

    await loadCart()
  },
  {
    immediate: true
  }
)
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />
      <div class="block md:flex">
        <div class="space-y-2">
          <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
            Корзина
          </h1>
          <p class="text-sm text-muted">
            Здесь собраны товары с единым диапазоном дат аренды для всего заказа.
          </p>
        </div>
        <UButton
          v-if="cartItems.length"
          color="primary"
          variant="outline"
          size="lg"
          icon="i-lucide-trash-2"
          class="rounded-2xl max-md:mt-6 md:ml-auto h-fit"
          @click="clearCart"
        >
          Очистить корзину
        </UButton>
      </div>
      <div
        v-if="!isHydrated || (isLoading && !cartItems.length)"
      >
        <CartSkeleton />
      </div>

      <div
        v-else-if="!storedItems.length"
      >
        <CartEmptyState />
      </div>

      <div
        v-else
        class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div class="space-y-4">
          <CartControls
            :order-type="orderType"
            :start-date="startDate"
            :end-date="endDate"
            :rental-point-options="rentalPointOptions"
            :selected-rental-point-id="selectedRentalPointId"
            :has-items="Boolean(storedItems.length)"
            @update-order-type="updateOrderType"
            @update-date-range="updateDateRange"
            @update-rental-point="updateRentalPoint"
          />

          <CartAlerts
            :error-message="errorMessage"
            :missing-product-ids="missingProductIds"
            @clear-missing="clearMissingItems"
          />
          <CartItemCard
            v-for="item in cartItems"
            :key="item.id"
            :item="item"
            :order-type="orderType"
            :start-date="startDate"
            :end-date="endDate"
            :rental-point-id="selectedRentalPointId"
            @update-amount="updateItemAmount(item.id, $event)"
            @remove="removeItem(item.id)"
          />
        </div>

        <aside class="xl:sticky xl:top-6 xl:self-start">
          <CartSummaryCard
            :order-type="orderType"
            :summary="summary"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
            :can-checkout="canCheckout"
          />
        </aside>
      </div>
    </UContainer>
  </section>
</template>
