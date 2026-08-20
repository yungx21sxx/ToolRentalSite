<script lang="ts" setup>
import type { RentalPoint } from '#shared/config/rental-points'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CartResponseSummary } from '#shared/types/client/response/cart.response'

import { computed } from 'vue'
import { formatPrice } from '~/common/utils/prices'

const props = defineProps<{
  orderType: OrderType
  summary: CartResponseSummary
  selectedRentalPoint: RentalPoint | null
  canCheckout: boolean
}>()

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
          Сводка заказа
        </h2>
        <p class="text-sm text-muted">
          Проверьте даты, точку проката и остатки перед оформлением.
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
          {{ isSelfPickup ? 'Пункт проката' : 'Тип получения' }}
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
          Выберите точку проката, чтобы корректно проверить остатки.
        </p>

        <p
          v-else
          class="mt-2 text-sm text-muted"
        >
          Для доставки пункт проката не требуется.
        </p>
      </div>

      <UButton
        to="/checkout"
        color="primary"
        size="lg"
        icon="i-lucide-receipt-text"
        class="w-full justify-center rounded-2xl"
        :disabled="!canCheckout"
      >
        Оформить заказ
      </UButton>
      <UAlert
        v-if="isSelfPickup && !selectedRentalPoint"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Вы не выбрали точку проката!"
        description="Пожалуйста, выберите точку проката."
      />

      <UAlert
        v-if="(isSelfPickup ? selectedRentalPoint : true) && !canCheckout"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Некоторые товары не доступны!"
        :description="isSelfPickup ? 'Пожалуйста, измените пункт выдачи или даты.' : 'Пожалуйста, измените даты аренды.'"
      />

      <p class="text-xs text-muted">
        Оформление пока заглушка. Для активации выберите даты и убедитесь, что все товары доступны.
      </p>
    </div>
  </div>
</template>
