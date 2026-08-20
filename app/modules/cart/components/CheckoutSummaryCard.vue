<script lang="ts" setup>
import type { RentalPoint } from '#shared/config/rental-points'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CartResponseSummary } from '#shared/types/client/response/cart.response'

import { computed } from 'vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'

const props = defineProps<{
  orderType: OrderType
  summary: CartResponseSummary
  deliveryAddress: string
  selectedRentalPoint: RentalPoint | null
  canSubmit: boolean
  isSubmitting?: boolean
  submitError?: string | null
  startDate: string | null
  endDate: string | null
}>()

const emit = defineEmits<{
  submit: []
}>()

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: props.startDate ? new Date(props.startDate) : null,
    endDate: props.endDate ? new Date(props.endDate) : null,
    emptyLabel: 'Даты не выбраны',
    month: 'long'
  })
})

const isSelfPickup = computed(() => {
  return props.orderType === 'self-pickup'
})

const orderTypeLabel = computed(() => {
  return isSelfPickup.value ? 'Самовывоз' : 'Доставка'
})
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
    <div class="space-y-4">
      <div class="space-y-1">
        <h2 class="text-xl font-semibold text-highlighted">
          Подтверждение заявки
        </h2>
        <p class="text-sm text-muted">
          Проверьте итоговую сводку перед будущей отправкой.
        </p>
      </div>

      <div class="space-y-3 rounded-2xl border border-default bg-neutral-50 p-4 text-sm">
        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Тип заказа</span>
          <span class="font-medium text-highlighted">{{ orderTypeLabel }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Товаров</span>
          <span class="font-medium text-highlighted">{{ summary.totalAmount }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Период</span>
          <span class="text-right font-medium text-highlighted">{{ formattedDates }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Суток аренды</span>
          <span class="font-medium text-highlighted">{{ summary.rentalDays }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Аренда</span>
          <span class="font-medium text-highlighted">{{ formatPrice(summary.totalPrice) }} руб</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Залог</span>
          <span class="font-medium text-highlighted">{{ formatPrice(summary.totalDeposit) }} руб</span>
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          {{ isSelfPickup ? 'Пункт проката' : 'Адрес доставки' }}
        </p>

        <div
          v-if="isSelfPickup && selectedRentalPoint"
          class="mt-2 space-y-1"
        >
          <p class="font-medium text-highlighted">
            {{ selectedRentalPoint.label }}
          </p>
          <p class="text-sm text-muted">
            {{ selectedRentalPoint.address }}
          </p>
        </div>

        <p
          v-else-if="isSelfPickup"
          class="mt-2 text-sm text-muted"
        >
          Пункт проката не выбран.
        </p>

        <p
          v-else
          class="mt-2 text-sm text-muted"
        >
          {{ deliveryAddress || 'Укажите адрес доставки перед отправкой заявки.' }}
        </p>
      </div>

      <UButton
        color="primary"
        size="lg"
        icon="i-lucide-send"
        class="w-full justify-center rounded-2xl"
        :disabled="!canSubmit"
        :loading="props.isSubmitting"
        @click="emit('submit')"
      >
        Отправить заявку
      </UButton>

      <UAlert
        v-if="props.submitError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="props.submitError"
      />

      <p class="text-xs text-muted">
        Отправка пока заглушка. Если нужно изменить даты, параметры получения или состав корзины, вернитесь назад.
      </p>
    </div>
  </div>
</template>
