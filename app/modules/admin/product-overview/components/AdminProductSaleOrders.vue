<script lang="ts" setup>
import type { ProductAdminSaleOrderRow } from '#shared/types/admin/response/product-admin-summary.response'

import { formatNumericDate } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { saleOrderStatusMap } from '~/modules/admin/sale-orders/constants/sale-order-table'

defineProps<{
  orders: ProductAdminSaleOrderRow[]
  doneCount: number
}>()

function formatDate(value: string) {
  return formatNumericDate(value)
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default shadow-sm">
    <div class="flex items-center justify-between gap-3 border-b border-default px-5 py-4">
      <h3 class="text-base font-semibold text-highlighted">
        Последние 10 заказов
      </h3>
      <p class="text-sm text-muted">
        {{ doneCount }} продано
      </p>
    </div>

    <div
      v-if="!orders.length"
      class="px-5 py-8 text-sm text-muted"
    >
      Заказов по этому товару пока нет.
    </div>

    <ul
      v-else
      class="divide-y divide-default"
    >
      <li
        v-for="order in orders"
        :key="order.id"
        class="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="min-w-0">
          <p class="font-medium text-highlighted">
            {{ order.customerName }}
          </p>
          <p class="text-sm text-muted">
            {{ formatDate(order.createdAt) }} · {{ order.phone }} · {{ order.pickupLabel }} · {{ order.quantity }} шт.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <span
            class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
            :class="saleOrderStatusMap[order.status].className"
          >
            {{ saleOrderStatusMap[order.status].label }}
          </span>
          <span class="text-sm font-medium text-highlighted">
            {{ formatPrice(order.amount) }} ₽
          </span>
          <UButton
            :to="`/admin/sales/${order.id}`"
            color="neutral"
            variant="ghost"
            size="sm"
          >
            Открыть
          </UButton>
        </div>
      </li>
    </ul>
  </div>
</template>
