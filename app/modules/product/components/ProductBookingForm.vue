<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { useCartStore } from '~/common/stores/cart'
import { useFavoritesStore } from '~/common/stores/favorites'
import { useSiteStore } from '~/common/stores/site'
import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { useProductStore } from '~/modules/product/stores/product'

const productStore = useProductStore()
const cartStore = useCartStore()
const favoritesStore = useFavoritesStore()
const siteStore = useSiteStore()
const { bookingQuery, item } = storeToRefs(productStore)

const product = computed(() => {
  const value = item.value

  if (!value || !('deposit' in value)) {
    return null
  }

  return value
})
const { rentalPointOptions } = storeToRefs(siteStore)

const isDatePickerOpen = ref(false)
const isConfirmOperationOpen = ref(false)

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

const dailyPrice = computed(() => product.value?.dailyPrice ?? 0)
const rentalDays = computed(() => product.value?.rentalDays ?? 0)
const deposit = computed(() => product.value?.deposit ?? 0)
const totalPrice = computed(() => product.value?.totalPrice ?? 0)
const isAvailable = computed(() => product.value?.isAvailable ?? false)

const cartItem = computed(() => {
  if (!product.value) {
    return null
  }

  return cartStore.items.find(item => item.uuid === product.value?.id) ?? null
})

const isInCart = computed(() => Boolean(cartItem.value))
const cartAmount = computed(() => cartItem.value?.amount ?? bookingQuery.value.amount)

const shouldConfirmDateChange = computed(() => {
  if (cartStore.items.length === 0) {
    return false
  }

  return cartStore.startDate !== bookingQuery.value.startDate
    || cartStore.endDate !== bookingQuery.value.endDate
})

const selectedDates = computed({
  get() {
    return {
      startDate: bookingQuery.value.startDate ? new Date(bookingQuery.value.startDate) : null,
      endDate: bookingQuery.value.endDate ? new Date(bookingQuery.value.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    productStore.setBookingQuery({
      startDate: value.startDate ? value.startDate.toISOString() : null,
      endDate: value.endDate ? value.endDate.toISOString() : null
    })
  }
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate
  })
})

const hasSelectedDates = computed(() => {
  return Boolean(bookingQuery.value.startDate || bookingQuery.value.endDate)
})

const hasCompleteDateRange = computed(() => {
  return Boolean(bookingQuery.value.startDate && bookingQuery.value.endDate)
})

const selectedOrderTypeModel = computed<OrderType>({
  get: () => bookingQuery.value.orderType ?? 'self-pickup',
  set: (value) => {
    productStore.setBookingQuery({
      orderType: value
    })
  }
})

const isSelfPickup = computed(() => {
  return selectedOrderTypeModel.value === 'self-pickup'
})

const selectedRentalPointModel = computed({
  get: () => rentalPointOptions.value.find(rentalPoint => rentalPoint.value === bookingQuery.value.rentalPointId)?.value ?? rentalPointOptions.value[0]?.value,
  set: (value: string | number | null) => {
    if (value === null) {
      productStore.setBookingQuery({ rentalPointId: null })
      return
    }

    if (typeof value !== 'string') {
      return
    }

    productStore.setBookingQuery({ rentalPointId: value })
  }
})

const hasSelectedRentalPoint = computed(() => {
  return !isSelfPickup.value || Boolean(bookingQuery.value.rentalPointId)
})

const selectedRentalPointStatusLabel = computed(() => {
  if (!hasSelectedRentalPoint.value) {
    return 'Не выбран'
  }

  return 'Выбран'
})

const selectedRentalPointStatusClass = computed(() => {
  return hasSelectedRentalPoint.value ? 'text-primary' : 'text-muted'
})

const bookingRequirementsAlert = computed(() => {
  const missingItems: string[] = []

  if (!hasCompleteDateRange.value) {
    missingItems.push('даты аренды')
  }

  if (isSelfPickup.value && !hasSelectedRentalPoint.value) {
    missingItems.push('пункт проката')
  }

  if (!missingItems.length) {
    return null
  }

  return {
    title: 'Чтобы добавить товар в корзину, заполните параметры аренды',
    description: `Не выбрано: ${missingItems.join(', ')}.`
  }
})

const canAddToCart = computed(() => {
  return isAvailable.value
    && hasCompleteDateRange.value
    && hasSelectedRentalPoint.value
})

const isFavorite = computed(() => {
  if (!product.value) {
    return false
  }

  return favoritesStore.has(product.value.id)
})

function addToCart() {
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

function updateCartAmount(value: number | null | undefined) {
  if (!product.value) {
    return
  }

  const normalizedAmount = value && value > 0 ? Math.floor(value) : 1

  cartStore.upsertItem({
    uuid: product.value.id,
    amount: normalizedAmount
  })
  productStore.setBookingQuery({ amount: normalizedAmount })
}

function removeFromCart() {
  if (!product.value) {
    return
  }

  cartStore.removeItem(product.value.id)
}

const confirmOperation = computed(() => ({
  title: 'Изменить даты всей брони?',
  subtitle: 'В корзине уже есть товары с другими датами. Если продолжить, даты для всех товаров в корзине будут изменены.',
  confirmText: 'Изменить даты',
  cancelText: 'Отмена',
  async onConfirm() {
    addToCart()
  }
}))

function toggleFavorite() {
  if (!product.value) {
    return
  }

  favoritesStore.toggle(product.value.id)
}

function handleAddToCart() {
  if (shouldConfirmDateChange.value) {
    isConfirmOperationOpen.value = true
    return
  }

  addToCart()
}

function handleCartAmountUpdate(value: number | null | undefined) {
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1

  updateCartAmount(normalizedValue)
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="space-y-4">
      <div class="space-y-1">
        <div class="flex items-start justify-between gap-3">
          <h2 class="text-xl font-semibold text-highlighted">
            Оформление аренды
          </h2>
        </div>

        <p class="text-sm text-muted">
          Выберите даты, пункт проката и количество.
        </p>
      </div>

      <div class="space-y-4">
        <div>
          <div class="mb-2 flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Тип заказа
            </p>
            <span class="text-xs text-primary">
              {{ orderTypeOptions.find(option => option.value === selectedOrderTypeModel)?.label ?? 'Самовывоз' }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <UButton
              v-for="option in orderTypeOptions"
              :key="option.value"
              color="primary"
              :variant="selectedOrderTypeModel === option.value ? 'solid' : 'outline'"
              size="lg"
              class="justify-center rounded-2xl"
              @click="selectedOrderTypeModel = option.value"
            >
              {{ option.label }}
            </UButton>
          </div>
        </div>

        <div>
          <div class="mb-2 flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Даты аренды
            </p>
            <span
              class="text-xs"
              :class="hasCompleteDateRange ? 'text-primary' : 'text-muted'"
            >
              {{ hasCompleteDateRange ? 'Выбраны' : 'Не выбраны' }}
            </span>
          </div>

          <div class="flex gap-2">
            <UButton
              color="neutral"
              variant="outline"
              size="lg"
              icon="i-lucide-calendar-days"
              class="min-w-0 flex-1 justify-start rounded-2xl"
              @click="isDatePickerOpen = true"
            >
              <span class="truncate">
                {{ formattedDates }}
              </span>
            </UButton>

            <UButton
              v-if="hasSelectedDates"
              color="neutral"
              variant="outline"
              size="lg"
              square
              icon="i-lucide-x"
              class="shrink-0 rounded-2xl"
              aria-label="Сбросить даты"
              @click="productStore.setBookingQuery({ startDate: null, endDate: null })"
            />
          </div>
        </div>

        <div
          v-if="isSelfPickup"
        >
          <div class="mb-2 flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Пункт проката
            </p>
            <span
              class="text-xs"
              :class="selectedRentalPointStatusClass"
            >
              {{ selectedRentalPointStatusLabel }}
            </span>
          </div>

          <div class="flex gap-2">
            <USelect
              v-model="selectedRentalPointModel"
              :items="rentalPointOptions"
              value-key="value"
              label-key="label"
              placeholder="Выберите пункт"
              size="lg"
              class="min-w-0 flex-1"
            />

            <UButton
              v-if="hasSelectedRentalPoint"
              color="neutral"
              variant="outline"
              size="lg"
              square
              icon="i-lucide-x"
              class="shrink-0 rounded-2xl"
              aria-label="Сбросить пункт проката"
              @click="productStore.setBookingQuery({ rentalPointId: null })"
            />
          </div>
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <div class="mb-3 flex items-center justify-between gap-2">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
            Краткий итог
          </p>
        </div>

        <div class="space-y-2 text-sm">
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Цена за сутки</span>
            <span class="font-medium text-highlighted">
              {{ formatPrice(dailyPrice) }} руб
            </span>
          </div>

          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Суток аренды</span>
            <span class="font-medium text-highlighted">
              {{ hasCompleteDateRange ? rentalDays : 'Не выбраны даты' }}
            </span>
          </div>

          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Количество</span>
            <span class="font-medium text-highlighted">
              {{ bookingQuery.amount }} шт.
            </span>
          </div>

          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Залог за весь срок</span>
            <span class="font-medium text-highlighted">
              {{ formatPrice(deposit) }} руб
            </span>
          </div>

          <div class="flex items-center justify-between gap-3 border-t border-default pt-3">
            <span class="text-muted">Итого за аренду</span>
            <span class="text-lg font-semibold text-highlighted">
              {{ hasCompleteDateRange ? `${formatPrice(totalPrice)} руб` : 'Выберите даты' }}
            </span>
          </div>
        </div>
        <p class="mt-3 text-xs text-muted">
          Залог вносится отдельно и не зависит от количества дней аренды.
        </p>
      </div>

      <div
        v-if="isInCart"
        class="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <UIcon
                name="i-lucide-shopping-cart"
                class="size-4 shrink-0 text-primary"
              />
              <p class="text-sm font-medium text-highlighted">
                Товар уже в корзине
              </p>
            </div>
            <p class="text-xs text-muted">
              Можно изменить количество или сразу перейти к оформлению.
            </p>
          </div>

          <UBadge
            color="primary"
            variant="subtle"
            size="sm"
            class="shrink-0 rounded-full"
          >
            В корзине
          </UBadge>
        </div>

        <div class="space-y-2">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
            Количество в корзине
          </p>

          <div class="flex gap-2">
            <UInputNumber
              :model-value="cartAmount"
              :min="1"
              :step="1"
              orientation="horizontal"
              size="lg"
              class="min-w-0 flex-1"
              @update:model-value="handleCartAmountUpdate"
            />

            <UButton
              color="neutral"
              variant="outline"
              size="lg"
              square
              icon="i-lucide-trash-2"
              class="shrink-0 rounded-2xl"
              aria-label="Удалить из корзины"
              @click="removeFromCart"
            />
          </div>
        </div>

        <div class="grid gap-2 sm:grid-cols-2">
          <UButton
            color="primary"
            size="lg"
            class="w-full justify-center rounded-2xl"
            :disabled="!canAddToCart"
            to="/cart"
          >
            Перейти в корзину
          </UButton>

          <UButton
            color="primary"
            variant="outline"
            size="lg"
            class="w-full justify-center rounded-2xl"
            :disabled="!canAddToCart"
            to="/checkout"
          >
            Оформить заявку
          </UButton>
        </div>
      </div>
      <UButton
        v-else-if="bookingRequirementsAlert"
        color="primary"
        block

        icon="i-lucide-calendar-days"
        class="rounded-xl"
        @click="isDatePickerOpen = true"
      >
        Выбрать даты
      </UButton>

      <UButton
        v-else
        color="primary"
        size="lg"
        icon="i-lucide-shopping-cart"
        class="w-full justify-center rounded-2xl"
        :disabled="!canAddToCart"
        @click="handleAddToCart"
      >
        Добавить в корзину
      </UButton>

      <UButton
        :color="isFavorite ? 'primary' : 'neutral'"
        :variant="isFavorite ? 'soft' : 'ghost'"
        size="lg"
        :icon="isFavorite ? 'i-lucide-heart-off' : 'i-lucide-heart'"
        class="w-full justify-center rounded-2xl"
        @click="toggleFavorite"
      >
        {{ isFavorite ? 'Убрать из избранного' : 'Добавить в избранное' }}
      </UButton>
    </div>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />

    <ConfirmOperationModal
      v-model:open="isConfirmOperationOpen"
      :operation="confirmOperation"
    />
  </div>
</template>
