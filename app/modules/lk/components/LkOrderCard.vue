<script lang="ts" setup>
import type { LkOrderResponse } from '#shared/types/client/response/lk-order.response'

import { formatPrice } from '~/common/utils/prices'
import { formatCreatedAt, formatOrderDates, getOrderTypeLabel, getRentStatus } from '../utils/format'
import LkProductRows from './LkProductRows.vue'

defineProps<{
  order: LkOrderResponse
}>()
</script>

<template>
  <article class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <span
          class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
          :class="getRentStatus(order.status).className"
        >
          {{ getRentStatus(order.status).label }}
        </span>
        <span class="truncate text-xs font-medium text-muted">
          #{{ order.id.slice(0, 8) }}
        </span>
      </div>

      <span class="text-right text-xs font-medium text-muted">
        Создан {{ formatCreatedAt(order.createdAt) }}
      </span>
    </div>

    <h2 class="mt-4 text-base font-semibold text-highlighted">
      Заказ №{{ order.id }}
    </h2>

    <div class="mt-2 grid gap-3 border-t border-default pt-4 sm:grid-cols-2">
      <div class="space-y-1">
        <p class="text-[11px] uppercase tracking-wide text-muted">
          Период
        </p>
        <p class="text-sm font-medium text-highlighted">
          {{ formatOrderDates(order) }}
        </p>
        <p class="text-xs text-muted">
          {{ order.rentalDays }} сут.
        </p>
      </div>

      <div class="space-y-1">
        <p class="text-[11px] uppercase tracking-wide text-muted">
          Тип
        </p>
        <p class="line-clamp-2 text-sm font-medium text-highlighted">
          {{ getOrderTypeLabel(order.type) }}
        </p>
      </div>
    </div>

    <div class="mt-2 space-y-1 border-t border-default pt-2">
      <p class="text-[11px] uppercase tracking-wide text-muted">
        {{ order.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
      </p>
      <p class="line-clamp-2 text-sm font-medium text-highlighted">
        {{ order.type === 'Delivery' ? (order.deliveryAddress || 'Адрес не указан') : order.pickupPoint.label }}
      </p>
      <p
        v-if="order.type !== 'Delivery'"
        class="text-xs text-muted"
      >
        {{ order.pickupPoint.phone || 'Телефон уточняется' }}
      </p>
    </div>

    <LkProductRows
      :order-id="order.id"
      :items="order.items"
    />

    <div class="mt-2 flex items-end justify-between gap-3 border-t border-default pt-2">
      <div class="space-y-1">
        <p class="text-[11px] uppercase tracking-wide text-muted">
          Итого
        </p>
        <div
          v-if="order.saleAmount > 0"
          class="space-y-1"
        >
          <p class="text-sm font-medium text-muted line-through">
            {{ formatPrice(order.totalCost) }} ₽
          </p>
          <p class="text-[18px] font-semibold text-highlighted">
            {{ formatPrice(order.saleTotalCost) }} ₽
          </p>
          <p class="text-xs text-muted">
            Скидка {{ order.saleAmount }}%
          </p>
        </div>
        <p
          v-else
          class="text-[18px] font-semibold text-highlighted"
        >
          {{ formatPrice(order.totalCost) }} ₽
        </p>
      </div>

      <div class="text-right">
        <p class="text-xs text-muted">
          Залог
        </p>
        <p class="text-sm font-medium text-highlighted">
          {{ formatPrice(order.totalDeposit) }} ₽
        </p>
      </div>
    </div>

    <div
      v-if="order.extraServices.length"
      class="mt-2 space-y-1 border-t border-default pt-2"
    >
      <div class="flex items-center justify-between gap-3">
        <p class="text-[11px] uppercase tracking-wide text-muted">
          Доп. услуги
        </p>
        <span class="text-xs text-muted">
          {{ order.extraServices.length }} поз.
        </span>
      </div>
      <div class="space-y-1.5">
        <div
          v-for="(service, serviceIndex) in order.extraServices"
          :key="`${order.id}-service-${serviceIndex}`"
          class="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
        >
          <span class="truncate text-sm text-highlighted">
            {{ service.name }}
          </span>
          <span class="shrink-0 text-sm font-medium text-highlighted">
            {{ formatPrice(service.price) }} ₽
          </span>
        </div>
      </div>
    </div>

    <div
      v-if="order.comment"
      class="mt-2 space-y-1 border-t border-default pt-2"
    >
      <p class="text-[11px] uppercase tracking-wide text-muted">
        Комментарий к заказу
      </p>
      <p class="text-sm text-highlighted">
        {{ order.comment }}
      </p>
    </div>
  </article>
</template>
