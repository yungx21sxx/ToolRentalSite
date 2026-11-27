<script lang="ts" setup>
import type { CheckoutResponse, ShopCheckoutResponse } from '#server/modules/checkout/types'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CheckoutDto } from '#shared/types/client/dto/checkout.dto'
import type { ShopCheckoutDto } from '#shared/types/client/dto/shop-checkout.dto'
import type { CartResponse, CartResponseItem, CartResponseSummary } from '#shared/types/client/response/cart.response'
import type { ShopCartResponse, ShopCartResponseItem, ShopCartResponseSummary } from '#shared/types/client/response/shop-cart.response'
import type { CheckoutCustomerFormState } from '~/modules/cart/types/checkout-form'

import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { bookingStatusLabel } from '#shared/orders/status'
import { ApiError, apiFetch } from '~/common/api/client'
import { useAuth } from '~/common/auth/useAuth'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useCartStore } from '~/common/stores/cart'
import { useShopCartStore } from '~/common/stores/shop-cart'
import { useSiteStore } from '~/common/stores/site'
import CartEmptyState from '~/modules/cart/components/CartEmptyState.vue'
import CartSkeleton from '~/modules/cart/components/CartSkeleton.vue'
import CheckoutBookingInfoCard from '~/modules/cart/components/CheckoutBookingInfoCard.vue'
import CheckoutCustomerFormCard from '~/modules/cart/components/CheckoutCustomerFormCard.vue'
import CheckoutItemCard from '~/modules/cart/components/CheckoutItemCard.vue'
import CheckoutSummaryCard from '~/modules/cart/components/CheckoutSummaryCard.vue'

const cartStore = useCartStore()
const shopCartStore = useShopCartStore()
const siteStore = useSiteStore()
const authStore = useAuth()
const notifications = useNotificationStore()

const { endDate, items: storedItems, orderType, startDate } = storeToRefs(cartStore)
const { items: shopItems } = storeToRefs(shopCartStore)
const { mode, rentalPointOptions, selectedRentalPoint, selectedRentalPointId } = storeToRefs(siteStore)

const isHydrated = ref(false)
const isLoading = ref(false)
const isSubmitting = ref(false)
const pendingPointMismatchToast = ref(false)
const errorMessage = ref<string | null>(null)
const submitError = ref<string | null>(null)
const checkoutSuccess = ref<CheckoutResponse | ShopCheckoutResponse | null>(null)
const missingProductIds = ref<string[]>([])
const cartItems = ref<CartResponseItem[]>([])
const saleCartItems = ref<ShopCartResponseItem[]>([])
const saleOrderType = ref<OrderType>('self-pickup')
const customerForm = ref<CheckoutCustomerFormState>({
  deliveryQuote: null,
  name: '',
  surname: '',
  email: '',
  phone: '',
  comment: '',
  agreeToPolicies: false
})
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

const orderTypeOptions: { label: string, value: OrderType }[] = [
  {
    label: 'Самовывоз',
    value: 'self-pickup'
  },
  {
    label: 'Доставка',
    value: 'delivery'
  }
]

const isSale = computed(() => mode.value === 'sale')
const activeOrderType = computed(() => isSale.value ? saleOrderType.value : orderType.value)
const activeStoredItems = computed(() => isSale.value ? shopItems.value : storedItems.value)
const visibleItems = computed(() => isSale.value ? saleCartItems.value : cartItems.value)
const activeSummary = computed(() => isSale.value ? saleSummary.value : summary.value)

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
      },
      {
        label: 'Оформление',
        to: '/shop/checkout'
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
    },
    {
      label: 'Оформление',
      to: '/checkout'
    }
  ]
})

const seoTitle = computed(() => isSale.value ? 'Оформление заказа' : 'Оформление заявки на аренду')
const seoDescription = computed(() => {
  return isSale.value
    ? 'Оформление заказа на покупку инструмента в DuckПрокат. Проверьте состав заказа и заполните контактные данные.'
    : 'Оформление заявки на аренду инструмента в DuckПрокат. Проверьте состав заказа, даты аренды и заполните контактные данные.'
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
  return activeOrderType.value === 'self-pickup'
})

const canSubmit = computed(() => {
  if (visibleItems.value.length === 0) {
    return false
  }

  if (isSale.value) {
    if (hasUnavailableItems.value) {
      return false
    }

    return isSelfPickup.value ? Boolean(selectedRentalPointId.value) : true
  }

  if (hasUnavailableItems.value && !hasPartialPointMismatch.value) {
    return false
  }

  return Boolean(startDate.value && endDate.value && (isSelfPickup.value ? selectedRentalPointId.value : true))
})

const hasRequiredCustomerFields = computed(() => {
  return Boolean(
    customerForm.value.name.trim()
    && customerForm.value.email.trim()
    && customerForm.value.phone.trim()
  )
})

const hasAcceptedPolicies = computed(() => {
  return customerForm.value.agreeToPolicies
})

const canSubmitRequest = computed(() => {
  return canSubmit.value
    && hasRequiredCustomerFields.value
    && (!isSelfPickup.value ? Boolean(customerForm.value.deliveryQuote) : true)
    && hasAcceptedPolicies.value
    && !isSubmitting.value
})

const checkoutBlockMessage = computed(() => {
  if (!isSale.value) {
    if (hasUnavailableItems.value && !hasPartialPointMismatch.value) {
      return 'В выбранном пункте выдачи нет доступных товаров. Выберите другой пункт или измените состав корзины.'
    }

    return 'Для завершения оформления должны быть выбраны даты аренды и пункт выдачи (для самовывоза).'
  }

  if (isSelfPickup.value && !selectedRentalPointId.value) {
    return 'Для самовывоза нужно выбрать пункт выдачи.'
  }

  return 'Для завершения оформления все товары должны быть в наличии.'
})

const successOrderId = computed(() => {
  const result = checkoutSuccess.value

  if (!result) {
    return ''
  }

  if ('saleOrderId' in result) {
    return result.saleOrderId
  }

  return result.bookingId
})

const selectedRentalPointModel = computed({
  get: () => selectedRentalPointId.value ?? undefined,
  set: (value: string | number | null) => {
    if (typeof value !== 'string') {
      return
    }

    pendingPointMismatchToast.value = true
    siteStore.setSelectedRentalPoint(value)
  }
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
      : 'Не удалось загрузить данные оформления'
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
      : 'Не удалось загрузить данные оформления'
  } finally {
    pendingPointMismatchToast.value = false
    isLoading.value = false
  }
}

async function submitSaleCheckout() {
  if (isSelfPickup.value && !selectedRentalPointId.value) {
    submitError.value = 'Для самовывоза нужно выбрать пункт выдачи.'
    return
  }

  if (!isSelfPickup.value && !customerForm.value.deliveryQuote) {
    submitError.value = 'Для доставки укажите адрес доставки.'
    return
  }

  if (!shopItems.value.length) {
    submitError.value = 'Корзина пуста. Добавьте товары перед оформлением заказа.'
    return
  }

  if (hasUnavailableItems.value) {
    submitError.value = 'Часть товаров недоступна для покупки. Проверьте корзину перед оформлением.'
    return
  }

  isSubmitting.value = true

  try {
    const response = await apiFetch<ShopCheckoutResponse>('/api/shop/cart/checkout', {
      method: 'POST',
      body: {
        items: shopItems.value,
        orderType: saleOrderType.value,
        rentalPointId: isSelfPickup.value ? selectedRentalPointId.value : null,
        deliveryAddress: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.address ?? null,
        deliveryLongitude: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.longitude ?? null,
        deliveryLatitude: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.latitude ?? null,
        name: customerForm.value.name.trim(),
        surname: customerForm.value.surname.trim() || null,
        email: customerForm.value.email.trim(),
        phone: customerForm.value.phone.trim(),
        comment: customerForm.value.comment.trim() || null
      } satisfies ShopCheckoutDto
    })

    checkoutSuccess.value = response
    window.scrollTo({ top: 0 })
    shopCartStore.clear()
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось отправить заказ'
  } finally {
    isSubmitting.value = false
  }
}

async function submitCheckout() {
  submitError.value = null

  if (!hasRequiredCustomerFields.value) {
    submitError.value = 'Заполните имя, почту и телефон перед отправкой заявки.'
    return
  }

  if (!hasAcceptedPolicies.value) {
    submitError.value = 'Нужно согласиться с обработкой персональных данных и пользовательским соглашением.'
    return
  }

  if (isSale.value) {
    await submitSaleCheckout()
    return
  }

  if (!startDate.value || !endDate.value) {
    submitError.value = 'Для отправки заявки должны быть выбраны даты аренды.'
    return
  }

  if (isSelfPickup.value && !selectedRentalPointId.value) {
    submitError.value = 'Для самовывоза нужно выбрать пункт проката.'
    return
  }

  if (!isSelfPickup.value && !customerForm.value.deliveryQuote) {
    submitError.value = 'Для доставки укажите адрес доставки.'
    return
  }

  if (!storedItems.value.length) {
    submitError.value = 'Корзина пуста. Добавьте товары перед оформлением заявки.'
    return
  }

  if (hasPartialPointMismatch.value) {
    notifications.warning(
      'Товары недоступны в выбранном пункте',
      'Часть товаров нет в данном пункте выдачи, но вы можете забрать их в разных пунктах.'
    )
  }

  isSubmitting.value = true

  try {
    const response = await apiFetch<CheckoutResponse>('/api/cart/checkout', {
      method: 'POST',
      body: {
        items: storedItems.value,
        orderType: orderType.value,
        rentalPointId: isSelfPickup.value ? selectedRentalPointId.value : null,
        deliveryAddress: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.address ?? null,
        deliveryLongitude: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.longitude ?? null,
        deliveryLatitude: isSelfPickup.value ? null : customerForm.value.deliveryQuote?.latitude ?? null,
        startDate: startDate.value,
        endDate: endDate.value,
        name: customerForm.value.name.trim(),
        surname: customerForm.value.surname.trim() || null,
        email: customerForm.value.email.trim(),
        phone: customerForm.value.phone.trim(),
        comment: customerForm.value.comment.trim() || null
      } satisfies CheckoutDto
    })

    checkoutSuccess.value = response
    window.scrollTo({ top: 0 })
    cartStore.clear()
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось отправить заявку'
  } finally {
    isSubmitting.value = false
  }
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
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />

      <div class="flex flex-col gap-2">
        <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          {{ isSale ? 'Оформление заказа' : 'Оформление заявки' }}
        </h1>
        <p
          v-if="isSale"
          class="text-sm text-muted"
        >
          Проверьте состав заказа, выберите самовывоз или доставку и заполните контактные данные.
        </p>
        <p
          v-else
          class="text-sm text-muted"
        >
          Здесь можно проверить состав заказа и заполнить контактные данные. Параметры аренды на этом шаге только для просмотра.
        </p>
      </div>

      <div
        v-if="errorMessage"
        class="rounded-3xl border border-error/30 bg-error/5 p-4 text-sm text-error"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="missingProductIds.length"
        class="rounded-3xl border border-warning/30 bg-warning/5 p-4 text-sm text-highlighted"
      >
        В корзине есть товары, которые больше недоступны. Для корректировки состава заказа вернитесь в корзину.
      </div>

      <div
        v-if="!canSubmit && activeStoredItems.length > 0 && !isLoading"
        class="rounded-3xl border border-warning/30 bg-warning/5 p-4 text-sm text-highlighted"
      >
        {{ checkoutBlockMessage }}
      </div>

      <div
        v-if="checkoutSuccess"
        class="rounded-3xl border border-success/30 bg-success/5 p-6 shadow-sm sm:p-8"
      >
        <div class="mx-auto max-w-2xl space-y-5 text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-success/12 text-success">
            <UIcon
              name="i-lucide-check"
              class="size-7"
            />
          </div>

          <div class="space-y-2">
            <h2 class="text-2xl font-semibold text-highlighted">
              {{ isSale ? 'Заказ успешно создан' : 'Заявка успешно создана' }}
            </h2>
            <p
              v-if="isSale"
              class="text-sm text-muted sm:text-base"
            >
              Мы получили ваш заказ и скоро свяжемся с вами для подтверждения.
            </p>
            <p
              v-else
              class="text-sm text-muted sm:text-base"
            >
              Мы получили вашу заявку и скоро свяжемся с вами для подтверждения деталей аренды.
            </p>
          </div>

          <div class="rounded-2xl border border-default bg-default p-4 text-left">
            <div class="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span class="text-muted">{{ isSale ? 'Номер заказа' : 'Номер заявки' }}</span>
              <span class="font-medium text-highlighted">{{ successOrderId }}</span>
            </div>

            <div class="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span class="text-muted">Статус</span>
              <span class="font-medium text-highlighted">{{ bookingStatusLabel.SiteRequest }}</span>
            </div>
          </div>

          <div
            v-if="authStore.isAuth"
            class="space-y-3"
          >
            <p
              v-if="isSale"
              class="text-sm text-muted"
            >
              Заказ привязан к вашему аккаунту. Сохраните номер заказа.
            </p>
            <p
              v-else
              class="text-sm text-muted"
            >
              Заявка уже привязана к вашему аккаунту. Статус заказа можно отслеживать в личном кабинете.
            </p>

            <div class="flex justify-center">
              <UButton
                :to="isSale ? '/shop/lk' : '/lk'"
                color="primary"
                size="lg"
                icon="i-lucide-user-round"
                class="rounded-2xl"
              >
                Перейти в личный кабинет
              </UButton>
            </div>
          </div>

          <div
            v-else
            class="space-y-3"
          >
            <p
              v-if="isSale"
              class="text-sm text-muted"
            >
              Если вы оформляли заказ как новый пользователь, кабинет уже создан на указанную почту.
            </p>
            <p
              v-else
              class="text-sm text-muted"
            >
              Чтобы отслеживать статус заказа, войдите в аккаунт. Если вы оформляли заявку как новый пользователь,
              кабинет уже создан на указанную почту.
            </p>

            <div class="flex flex-col justify-center gap-3 sm:flex-row">
              <UButton
                color="primary"
                size="lg"
                icon="i-lucide-log-in"
                class="rounded-2xl"
                @click="authStore.openAuthModal()"
              >
                Войти в аккаунт
              </UButton>

              <UButton
                to="/"
                color="neutral"
                variant="outline"
                size="lg"
                class="rounded-2xl"
              >
                На главную
              </UButton>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="!isHydrated || (isLoading && !visibleItems.length)">
        <CartSkeleton />
      </div>

      <div v-else-if="!activeStoredItems.length">
        <CartEmptyState :catalog-to="isSale ? '/shop/catalog' : '/catalog'" />
      </div>

      <div
        v-else
        class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div class="space-y-6">
          <div
            v-if="isSale"
            class="rounded-3xl border border-default bg-default p-5 shadow-sm"
          >
            <div class="space-y-4">
              <div class="space-y-1">
                <h2 class="text-xl font-semibold text-highlighted">
                  Получение заказа
                </h2>
                <p class="text-sm text-muted">
                  Выберите самовывоз или доставку.
                </p>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <UButton
                  v-for="option in orderTypeOptions"
                  :key="option.value"
                  color="primary"
                  :variant="saleOrderType === option.value ? 'solid' : 'outline'"
                  size="lg"
                  class="justify-center rounded-2xl"
                  @click="saleOrderType = option.value"
                >
                  {{ option.label }}
                </UButton>
              </div>

              <div
                v-if="isSelfPickup"
                class="rounded-2xl border border-default bg-neutral-50 p-4"
              >
                <p class="text-xs font-medium uppercase tracking-wide text-muted">
                  Пункт выдачи
                </p>
                <USelect
                  v-model="selectedRentalPointModel"
                  :items="rentalPointOptions"
                  value-key="value"
                  label-key="label"
                  placeholder="Выберите пункт"
                  size="lg"
                  class="mt-2 w-full"
                />
                <p
                  v-if="selectedRentalPoint"
                  class="mt-2 text-sm text-muted"
                >
                  {{ selectedRentalPoint.address }}
                </p>
              </div>
            </div>
          </div>

          <CheckoutBookingInfoCard
            v-else
            :order-type="orderType"
            :start-date="startDate"
            :end-date="endDate"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
          />

          <CheckoutCustomerFormCard
            :order-type="activeOrderType"
            :model-value="customerForm"
            @update:model-value="customerForm = $event"
          />

          <div class="space-y-4">
            <div class="space-y-1">
              <h2 class="text-xl font-semibold text-highlighted">
                Товары в заказе
              </h2>
              <p class="text-sm text-muted">
                Здесь отображается финальный состав корзины без возможности редактирования.
              </p>
            </div>

            <template v-if="isSale">
              <CheckoutItemCard
                v-for="item in saleCartItems"
                :key="item.id"
                mode="sale"
                :item="item"
              />
            </template>
            <template v-else>
              <CheckoutItemCard
                v-for="item in cartItems"
                :key="item.id"
                mode="rent"
                :item="item"
                :order-type="orderType"
                :start-date="startDate"
                :end-date="endDate"
                :rental-point-id="selectedRentalPointId"
              />
            </template>
          </div>
        </div>

        <aside class="xl:sticky xl:top-6 xl:self-start">
          <CheckoutSummaryCard
            :mode="isSale ? 'sale' : 'rent'"
            :order-type="activeOrderType"
            :summary="activeSummary"
            :delivery-address="customerForm.deliveryQuote?.address ?? ''"
            :delivery-cost="isSelfPickup ? null : (customerForm.deliveryQuote?.cost ?? null)"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
            :can-submit="canSubmitRequest"
            :is-submitting="isSubmitting"
            :submit-error="submitError"
            :start-date="isSale ? null : startDate"
            :end-date="isSale ? null : endDate"
            @submit="submitCheckout"
          />
        </aside>
      </div>
    </UContainer>
  </section>
</template>
