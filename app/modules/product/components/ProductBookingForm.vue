<script lang="ts" setup>
import type { RentalPointOption } from '#shared/config/rental-points'
import type { ProductBookingQuery } from '../utils/product-query'

import { computed, ref } from 'vue'

import { useFavoritesStore } from '~/common/stores/favorites'
import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'

const props = defineProps<{
  productId: string
  bookingQuery: ProductBookingQuery
  rentalPointOptions: RentalPointOption[]
  rentalDays: number
  totalPrice: number
  isAvailable: boolean
  isInCart: boolean
  cartAmount: number
  shouldConfirmDateChange: boolean
}>()

const emit = defineEmits<{
  change: [Partial<ProductBookingQuery>]
  addToCart: []
  updateCartAmount: [number | null | undefined]
  removeFromCart: []
}>()

const favoritesStore = useFavoritesStore()
const isDatePickerOpen = ref(false)
const isConfirmOperationOpen = ref(false)

const amountModel = computed<number>({
  get() {
    return props.bookingQuery.amount
  },
  set(value) {
    emit('change', {
      amount: value && value > 0 ? Math.floor(value) : 1
    })
  }
})

const selectedDates = computed({
  get() {
    return {
      startDate: props.bookingQuery.startDate ? new Date(props.bookingQuery.startDate) : null,
      endDate: props.bookingQuery.endDate ? new Date(props.bookingQuery.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    emit('change', {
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
  return Boolean(props.bookingQuery.startDate || props.bookingQuery.endDate)
})

const hasCompleteDateRange = computed(() => {
  return Boolean(props.bookingQuery.startDate && props.bookingQuery.endDate)
})

const selectedRentalPointModel = computed({
  get: () => props.bookingQuery.rentalPointId ?? props.rentalPointOptions[0]?.value,
  set: (value: string | number | null) => {
    if (value === null) {
      emit('change', { rentalPointId: null })
      return
    }

    if (typeof value !== 'string') {
      return
    }

    emit('change', { rentalPointId: value })
  }
})

const hasSelectedRentalPoint = computed(() => {
  return Boolean(props.bookingQuery.rentalPointId)
})

const bookingRequirementsAlert = computed(() => {
  const missingItems: string[] = []

  if (!hasCompleteDateRange.value) {
    missingItems.push('даты аренды')
  }

  if (!hasSelectedRentalPoint.value) {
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
  return props.isAvailable && hasCompleteDateRange.value && hasSelectedRentalPoint.value
})

const isFavorite = computed(() => {
  return favoritesStore.has(props.productId)
})

const confirmOperation = computed(() => ({
  title: 'Изменить даты всей брони?',
  subtitle: 'В корзине уже есть товары с другими датами. Если продолжить, даты для всех товаров в корзине будут изменены.',
  confirmText: 'Изменить даты',
  cancelText: 'Отмена',
  async onConfirm() {
    emit('addToCart')
  }
}))

function toggleFavorite() {
  favoritesStore.toggle(props.productId)
}

function handleAddToCart() {
  if (props.shouldConfirmDateChange) {
    isConfirmOperationOpen.value = true
    return
  }

  emit('addToCart')
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-4 sm:p-5">
    <div class="flex flex-col gap-3">
      <div class="space-y-1">
        <h2 class="text-xl font-semibold text-highlighted">
          Оформление аренды
        </h2>
        <p class="text-sm text-muted">
          Выберите параметры аренды. Корзину подключим следующим шагом.
        </p>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-3">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Количество
        </p>

        <UInputNumber
          v-model="amountModel"
          :min="1"
          :step="1"
          orientation="vertical"
          size="lg"
          class="w-full"
        />
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-3">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Даты аренды
        </p>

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
            @click="emit('change', { startDate: null, endDate: null })"
          />
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-3">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Пункт проката
        </p>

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
            @click="emit('change', { rentalPointId: null })"
          />
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <div class="space-y-2 text-sm">
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Суток аренды</span>
            <span class="font-medium text-highlighted">{{ rentalDays }}</span>
          </div>

          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Итого</span>
            <span class="text-base font-semibold text-highlighted">{{ formatPrice(totalPrice) }} руб</span>
          </div>
        </div>
      </div>

      <div
        v-if="props.isInCart"
        class="rounded-2xl border border-primary/20 bg-primary/5 p-4"
      >
        <div class="flex items-start gap-3">
          <UIcon
            name="i-lucide-shopping-cart"
            class="mt-0.5 size-5 shrink-0 text-primary"
          />

          <div class="min-w-0 flex-1 space-y-3">
            <div>
              <p class="text-sm font-medium text-highlighted">
                Товар уже в корзине
              </p>
              <p class="mt-1 text-xs text-muted">
                Можно сразу изменить количество или удалить товар из корзины.
              </p>
            </div>

            <div class="space-y-2">
              <p class="text-xs font-medium uppercase tracking-wide text-muted">
                Количество в корзине
              </p>

              <div class="flex gap-2">
                <UInputNumber
                  :model-value="props.cartAmount"
                  :min="1"
                  :step="1"
                  orientation="horizontal"
                  size="lg"
                  class="min-w-0 flex-1"
                  @update:model-value="emit('updateCartAmount', $event)"
                />

                <UButton
                  color="neutral"
                  variant="outline"
                  size="lg"
                  square
                  icon="i-lucide-trash-2"
                  class="shrink-0 rounded-2xl"
                  aria-label="Удалить из корзины"
                  @click="emit('removeFromCart')"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <UAlert
        v-else-if="bookingRequirementsAlert"
        color="warning"
        variant="soft"
        icon="i-lucide-circle-alert"
        :title="bookingRequirementsAlert.title"
        :description="bookingRequirementsAlert.description"
      >
        <template
          v-if="!hasCompleteDateRange"
          #actions
        >
          <UButton
            color="primary"
            variant="outline"
            size="sm"
            icon="i-lucide-calendar-days"
            class="rounded-xl"
            @click="isDatePickerOpen = true"
          >
            Выбрать даты
          </UButton>
        </template>
      </UAlert>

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
        :variant="isFavorite ? 'soft' : 'outline'"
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
