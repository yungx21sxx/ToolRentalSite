<script lang="ts" setup>
import { formatPrice } from '~/common/utils/prices'

defineProps<{
  orderId: string
  items: Array<{
    productId: string
    name: string
    SKU: string
    photo: string | null
    quantity: number
    totalPrice: number
  }>
}>()
</script>

<template>
  <div class="mt-2 space-y-1 border-t border-default pt-2">
    <div class="flex items-center justify-between gap-3">
      <p class="text-[11px] uppercase tracking-wide text-muted">
        Товары
      </p>
      <span class="text-xs text-muted">
        {{ items.length }} поз.
      </span>
    </div>
    <div
      v-if="items.length"
      class="space-y-1.5"
    >
      <div
        v-for="item in items"
        :key="`${orderId}-${item.productId}`"
        class="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
      >
        <div class="flex min-w-0 items-center gap-3">
          <img
            :src="item.photo || '/product-mock.png'"
            :alt="item.name"
            class="h-12 w-12 shrink-0 rounded-2xl border border-default object-cover"
            loading="lazy"
          >
          <div class="min-w-0">
            <p class="truncate text-sm font-medium text-highlighted">
              {{ item.name }}
            </p>
            <p class="truncate text-xs text-muted">
              Артикул: {{ item.SKU }} · {{ item.quantity }} шт.
            </p>
          </div>
        </div>
        <p class="shrink-0 text-sm font-medium text-highlighted">
          {{ formatPrice(item.totalPrice) }} ₽
        </p>
      </div>
    </div>
  </div>
</template>
