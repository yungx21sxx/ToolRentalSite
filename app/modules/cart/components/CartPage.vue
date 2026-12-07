<script lang="ts" setup>
import type { CartResponse, CartResponseItem, CartResponseSummary } from '#shared/types/client/response/cart.response'
import type { ShopCartResponse, ShopCartResponseItem, ShopCartResponseSummary } from '#shared/types/client/response/shop-cart.response'

import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useCartStore } from '~/common/stores/cart'
import { useShopCartStore } from '~/common/stores/shop-cart'
import { useSiteStore } from '~/common/stores/site'
import SiteModeSwitch from '~/common/ui/menu/components/SiteModeSwitch.vue'
import CartAlerts from './CartAlerts.vue'
import CartControls from './CartControls.vue'
import CartEmptyState from './CartEmptyState.vue'
import CartItemCard from './CartItemCard.vue'
import CartSkeleton from './CartSkeleton.vue'
import CartSummaryCard from './CartSummaryCard.vue'

const cartStore = useCartStore()
const shopCartStore = useShopCartStore()
const siteStore = useSiteStore()
const notifications = useNotificationStore()

useHead({
  bodyAttrs: {
    class: 'product-page-bg'
  }
})

const { endDate, items: storedItems, orderType, startDate } = storeToRefs(cartStore)
const { items: shopItems } = storeToRefs(shopCartStore)
const { mode, rentalPointOptions, selectedRentalPoint, selectedRentalPointId } = storeToRefs(siteStore)

const isHydrated = ref(false)
const isLoading = ref(false)
const pendingPointMismatchToast = ref(false)
const errorMessage = ref<string | null>(null)
const missingProductIds = ref<string[]>([])
const cartItems = ref<CartResponseItem[]>([])
const saleCartItems = ref<ShopCartResponseItem[]>([])
const summary = ref<CartResponseSummary>({
  totalAmount: 0,
  totalPrice: 0,
  totalDeposit: 0,
  rentalDays: 1
})
const saleSummary = ref<ShopCartResponseSummary>({
  totalAmount: 0,
  totalPrice: 0
})

const isSale = computed(() => mode.value === 'sale')
const storedCount = computed(() => isSale.value ? shopItems.value.length : storedItems.value.length)
const visibleItems = computed(() => isSale.value ? saleCartItems.value : cartItems.value)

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
        label: 'Корзина',
        to: '/shop/cart'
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
      label: 'Корзина',
      to: '/cart'
    }
  ]
})

const seoTitle = computed(() => isSale.value ? 'Корзина покупки' : 'Корзина аренды')
const seoDescription = computed(() => {
  return isSale.value
    ? 'Корзина покупки DuckПрокат. Проверьте выбранные товары и стоимость заказа перед оформлением.'
    : 'Корзина аренды DuckПрокат. Проверьте выбранные товары, даты проката, пункт выдачи и стоимость заказа перед оформлением.'
})

useSeoMeta({
  title: () => seoTitle.value,
  description: () => seoDescription.value,
  ogTitle: () => seoTitle.value,
  ogDescription: () => seoDescription.value
})

const hasUnavailableItems = computed(() => {
  return visibleItems.value.some(item => !item.isAvailable)
})

const hasPartialPointMismatch = computed(() => {
  if (isSale.value || visibleItems.value.length < 2) {
    return false
  }

  return hasUnavailableItems.value && visibleItems.value.some(item => item.isAvailable)
})

const isSelfPickup = computed(() => {
  return orderType.value === 'self-pickup'
})

const canCheckout = computed(() => {
  if (visibleItems.value.length === 0) {
    return false
  }

  if (isSale.value) {
    return !hasUnavailableItems.value
  }

  if (hasUnavailableItems.value && !hasPartialPointMismatch.value) {
    return false
  }

  return Boolean(startDate.value && endDate.value && (isSelfPickup.value ? selectedRentalPointId.value : true))
})

function getEmptySummary(): CartResponseSummary {
  return {
    totalAmount: 0,
    totalPrice: 0,
    totalDeposit: 0,
    rentalDays: 1
  }
}

function getEmptySaleSummary(): ShopCartResponseSummary {
  return {
    totalAmount: 0,
    totalPrice: 0
  }
}

function updateItemAmount(id: string, value: number | null | undefined) {
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1

  if (isSale.value) {
    const stock = saleCartItems.value.find(item => item.id === id)?.saleStock ?? 0

    shopCartStore.upsertItem({
      slug: id,
      amount: stock > 0 ? Math.min(normalizedValue, stock) : normalizedValue
    })
    return
  }

  cartStore.upsertItem({
    uuid: id,
    amount: normalizedValue
  })
}

function removeItem(id: string) {
  if (isSale.value) {
    shopCartStore.removeItem(id)
    return
  }

  cartStore.removeItem(id)
}

function clearMissingItems() {
  for (const productId of missingProductIds.value) {
    removeItem(productId)
  }
}

function clearCart() {
  if (isSale.value) {
    shopCartStore.clear()
  } else {
    cartStore.clear()
  }

  cartItems.value = []
  saleCartItems.value = []
  summary.value = getEmptySummary()
  saleSummary.value = getEmptySaleSummary()
  missingProductIds.value = []
  errorMessage.value = null
}

async function loadSaleCart() {
  if (shopItems.value.length === 0) {
    saleCartItems.value = []
    saleSummary.value = getEmptySaleSummary()
    missingProductIds.value = []
    errorMessage.value = null
    return
  }

  isLoading.value = true
  errorMessage.value = null

  try {
    const response = await apiFetch<ShopCartResponse>('/api/shop/cart/items', {
      method: 'POST',
      body: {
        items: shopItems.value
      }
    })

    saleCartItems.value = response.items
    saleSummary.value = response.summary
    missingProductIds.value = response.missingProductIds
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить корзину'
  } finally {
    isLoading.value = false
  }
}

async function loadCart() {
  if (!isHydrated.value) {
    return
  }

  if (isSale.value) {
    await loadSaleCart()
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

    if (pendingPointMismatchToast.value) {
      const hasUnavailable = response.items.some(item => !item.isAvailable)
      const hasAvailable = response.items.some(item => item.isAvailable)

      if (response.items.length >= 2 && hasUnavailable && hasAvailable) {
        notifications.warning(
          'Товары недоступны в выбранном пункте',
          'Часть товаров нет в данном пункте выдачи, но вы можете забрать их в разных пунктах.'
        )
      }
    }
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить корзину'
  } finally {
    pendingPointMismatchToast.value = false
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
  pendingPointMismatchToast.value = true
  siteStore.setSelectedRentalPoint(value)
}

onMounted(() => {
  isHydrated.value = true
})

watch(
  () => {
    if (isSale.value) {
      return [
        isHydrated.value,
        mode.value,
        JSON.stringify(shopItems.value)
      ]
    }

    return [
      isHydrated.value,
      mode.value,
      orderType.value,
      selectedRentalPointId.value,
      startDate.value,
      endDate.value,
      JSON.stringify(storedItems.value)
    ]
  },
  async (values) => {
    if (!values[0]) {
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
  <section class="bg-white py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />
      <div class="block md:flex">
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
              Корзина
            </h1>
            <SiteModeSwitch />
          </div>
          <p class="text-sm text-muted">
            {{ isSale ? 'Здесь собраны товары для покупки.' : 'Здесь собраны товары с единым диапазоном дат аренды для всего заказа.' }}
          </p>
        </div>
        <UButton
          v-if="visibleItems.length"
          color="primary"
          variant="outline"

          icon="i-lucide-trash-2"
          class="rounded-2xl max-md:mt-6 md:ml-auto h-fit"
          @click="clearCart"
        >
          Очистить корзину
        </UButton>
      </div>
      <div
        v-if="!isHydrated || (isLoading && !visibleItems.length)"
      >
        <CartSkeleton />
      </div>

      <div
        v-else-if="!storedCount"
      >
        <CartEmptyState :catalog-to="isSale ? '/shop/catalog' : '/catalog'" />
      </div>

      <div
        v-else
        class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div class="space-y-4">
          <CartControls
            v-if="!isSale"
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

          <div class="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
            <template v-if="isSale">
              <CartItemCard
                v-for="item in saleCartItems"
                :key="item.id"
                mode="sale"
                :item="item"
                @update-amount="updateItemAmount(item.id, $event)"
                @remove="removeItem(item.id)"
              />
            </template>
            <template v-else>
              <CartItemCard
                v-for="item in cartItems"
                :key="item.id"
                mode="rent"
                :item="item"
                :order-type="orderType"
                :start-date="startDate"
                :end-date="endDate"
                :rental-point-id="selectedRentalPointId"
                @update-amount="updateItemAmount(item.id, $event)"
                @remove="removeItem(item.id)"
              />
            </template>
          </div>
        </div>

        <aside class="xl:sticky xl:top-6 xl:self-start">
          <CartSummaryCard
            v-if="isSale"
            mode="sale"
            :summary="saleSummary"
            :can-checkout="canCheckout"
          />
          <CartSummaryCard
            v-else
            mode="rent"
            :order-type="orderType"
            :summary="summary"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
            :can-checkout="canCheckout"
            :has-point-mismatch="hasPartialPointMismatch"
            :has-hard-point-block="hasUnavailableItems && !hasPartialPointMismatch"
          />
        </aside>
      </div>
    </UContainer>
  </section>
</template>
