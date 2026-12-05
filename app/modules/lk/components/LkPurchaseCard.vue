<script lang="ts" setup>
import type { LkPurchaseResponse } from '#shared/types/client/response/lk-purchase.response'

import { formatPrice } from '~/common/utils/prices'
import { formatCreatedAt, getPurchaseStatus, purchaseTotal } from '../utils/format'
import LkProductRows from './LkProductRows.vue'

defineProps<{
  order: LkPurchaseResponse
}>()
</script>

<template>
  <article class="rounded-2xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <span
          class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
          :class="getPurchaseStatus(order.status).className"
        >
          {{ getPurchaseStatus(order.status).label }}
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
      Покупка №{{ order.id }}
    </h2>

    <div class="mt-2 space-y-1 border-t border-default pt-2">
      <p class="text-[11px] uppercase tracking-wide text-muted">
        {{ order.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
      </p>
      <p class="line-clamp-2 text-sm font-medium text-highlighted">
        {{ order.type === 'Delivery' ? (order.deliveryAddress || 'Адрес не указан') : order.pickupPoint.label }}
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
        <p
          v-if="order.saleAmount > 0"
          class="text-sm font-medium text-muted line-through"
        >
          {{ formatPrice(order.totalCost + order.deliveryCost) }} ₽
        </p>
        <p class="text-[18px] font-semibold text-highlighted">
          {{ formatPrice(purchaseTotal(order)) }} ₽
        </p>
      </div>
      <div
        v-if="order.deliveryCost > 0"
        class="text-right"
      >
        <p class="text-xs text-muted">
          Доставка
        </p>
        <p class="text-sm font-medium text-highlighted">
          {{ formatPrice(order.deliveryCost) }} ₽
        </p>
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
