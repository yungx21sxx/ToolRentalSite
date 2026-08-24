<script lang="ts" setup>
import type { CheckoutResponse } from '#server/modules/checkout/types'
import type { CheckoutDto } from '#shared/types/client/dto/checkout.dto'
import type { CartResponse, CartResponseItem, CartResponseSummary } from '#shared/types/client/response/cart.response'
import type { CheckoutCustomerFormState } from '~/modules/cart/types/checkout-form'

import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useAuth } from '~/common/auth/useAuth'
import { useCartStore } from '~/common/stores/cart'
import { useRentalPointStore } from '~/common/stores/rental-point'
import CartEmptyState from '~/modules/cart/components/CartEmptyState.vue'
import CartSkeleton from '~/modules/cart/components/CartSkeleton.vue'
import CheckoutBookingInfoCard from '~/modules/cart/components/CheckoutBookingInfoCard.vue'
import CheckoutCustomerFormCard from '~/modules/cart/components/CheckoutCustomerFormCard.vue'
import CheckoutItemCard from '~/modules/cart/components/CheckoutItemCard.vue'
import CheckoutSummaryCard from '~/modules/cart/components/CheckoutSummaryCard.vue'

const cartStore = useCartStore()
const rentalPointStore = useRentalPointStore()
const authStore = useAuth()

const { endDate, items: storedItems, orderType, startDate } = storeToRefs(cartStore)
const { selectedRentalPoint, selectedRentalPointId } = storeToRefs(rentalPointStore)

const isHydrated = ref(false)
const isLoading = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)
const submitError = ref<string | null>(null)
const checkoutSuccess = ref<CheckoutResponse | null>(null)
const missingProductIds = ref<string[]>([])
const cartItems = ref<CartResponseItem[]>([])
const customerForm = ref<CheckoutCustomerFormState>({
  deliveryAddress: '',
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

const breadcrumbItems = [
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

useSeoMeta({
  title: 'Оформление заявки на аренду',
  description: 'Оформление заявки на аренду инструмента в DuckПрокат. Проверьте состав заказа, даты аренды и заполните контактные данные.',
  ogTitle: 'Оформление заявки на аренду',
  ogDescription: 'Оформление заявки на аренду инструмента в DuckПрокат. Проверьте состав заказа, даты аренды и заполните контактные данные.'
})

const hasUnavailableItems = computed(() => {
  return cartItems.value.some(item => !item.isAvailable)
})

const isSelfPickup = computed(() => {
  return orderType.value === 'self-pickup'
})

const canSubmit = computed(() => {
  return cartItems.value.length > 0
    && !hasUnavailableItems.value
    && Boolean(startDate.value && endDate.value && (isSelfPickup.value ? selectedRentalPointId.value : true))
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
    && (!isSelfPickup.value ? Boolean(customerForm.value.deliveryAddress.trim()) : true)
    && hasAcceptedPolicies.value
    && !isSubmitting.value
})

function getEmptySummary(): CartResponseSummary {
  return {
    totalAmount: 0,
    totalPrice: 0,
    totalDeposit: 0,
    rentalDays: 1
  }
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
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить данные оформления'
  } finally {
    isLoading.value = false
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

  if (!startDate.value || !endDate.value) {
    submitError.value = 'Для отправки заявки должны быть выбраны даты аренды.'
    return
  }

  if (isSelfPickup.value && !selectedRentalPointId.value) {
    submitError.value = 'Для самовывоза нужно выбрать пункт проката.'
    return
  }

  if (!isSelfPickup.value && !customerForm.value.deliveryAddress.trim()) {
    submitError.value = 'Для доставки укажите адрес доставки.'
    return
  }

  if (!storedItems.value.length) {
    submitError.value = 'Корзина пуста. Добавьте товары перед оформлением заявки.'
    return
  }

  isSubmitting.value = true

  try {
    const response = await apiFetch<CheckoutResponse>('/api/cart/checkout', {
      method: 'POST',
      body: {
        items: storedItems.value,
        orderType: orderType.value,
        rentalPointId: isSelfPickup.value ? selectedRentalPointId.value : null,
        deliveryAddress: isSelfPickup.value ? null : customerForm.value.deliveryAddress.trim(),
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

      <div class="flex flex-col gap-2">
        <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Оформление заявки
        </h1>
        <p class="text-sm text-muted">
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
        v-if="!canSubmit && storedItems.length > 0 && !isLoading"
        class="rounded-3xl border border-warning/30 bg-warning/5 p-4 text-sm text-highlighted"
      >
        Для завершения оформления должны быть выбраны даты аренды, а все товары должны быть доступны.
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
              Заявка успешно создана
            </h2>
            <p class="text-sm text-muted sm:text-base">
              Мы получили вашу заявку и скоро свяжемся с вами для подтверждения деталей аренды.
            </p>
          </div>

          <div class="rounded-2xl border border-default bg-default p-4 text-left">
            <div class="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span class="text-muted">Номер заявки</span>
              <span class="font-medium text-highlighted">{{ checkoutSuccess.bookingId }}</span>
            </div>

            <div class="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span class="text-muted">Статус</span>
              <span class="font-medium text-highlighted">Ожидает подтверждения</span>
            </div>
          </div>

          <div
            v-if="authStore.isAuth"
            class="space-y-3"
          >
            <p class="text-sm text-muted">
              Заявка уже привязана к вашему аккаунту. Статус заказа можно отслеживать в личном кабинете.
            </p>

            <div class="flex justify-center">
              <UButton
                to="/lk"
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
            <p class="text-sm text-muted">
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

      <div v-else-if="!isHydrated || (isLoading && !cartItems.length)">
        <CartSkeleton />
      </div>

      <div v-else-if="!storedItems.length">
        <CartEmptyState />
      </div>

      <div
        v-else
        class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div class="space-y-6">
          <CheckoutBookingInfoCard
            :order-type="orderType"
            :start-date="startDate"
            :end-date="endDate"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
          />

          <CheckoutCustomerFormCard
            :order-type="orderType"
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

            <CheckoutItemCard
              v-for="item in cartItems"
              :key="item.id"
              :item="item"
              :order-type="orderType"
              :start-date="startDate"
              :end-date="endDate"
              :rental-point-id="selectedRentalPointId"
            />
          </div>
        </div>

        <aside class="xl:sticky xl:top-6 xl:self-start">
          <CheckoutSummaryCard
            :order-type="orderType"
            :summary="summary"
            :delivery-address="customerForm.deliveryAddress"
            :selected-rental-point="isSelfPickup ? selectedRentalPoint : null"
            :can-submit="canSubmitRequest"
            :is-submitting="isSubmitting"
            :submit-error="submitError"
            :start-date="startDate"
            :end-date="endDate"
            @submit="submitCheckout"
          />
        </aside>
      </div>
    </UContainer>
  </section>
</template>
