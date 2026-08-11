<script lang="ts" setup>
import type { ProductResponse } from '#shared/types/client/response/product.response'

import { formatPrice } from '~/common/utils/prices'

defineProps<{
  product: ProductResponse
}>()
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 sm:p-6">
    <div class="flex flex-col gap-2 border-b border-default pb-4">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ product.name }}
      </h1>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span
          class="inline-flex items-center gap-2"
          :class="product.isAvailable ? 'text-[#76b82a]' : 'text-error'"
        >
          <span class="size-2 rounded-full bg-current" />
          <span class="font-medium">
            {{ product.isAvailable ? 'В наличии' : 'Нет в наличии' }}
          </span>
        </span>

        <span class="text-muted">
          Артикул: {{ product.SKU }}
        </span>

        <span class="text-muted">
          Остаток: {{ product.availableQuantity }} шт.
        </span>
      </div>
    </div>

    <div class="mt-5 grid gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Цена за сутки
        </p>
        <p class="mt-2 text-xl font-semibold text-highlighted">
          {{ formatPrice(product.dailyPrice) }} руб
        </p>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Залог
        </p>
        <p class="mt-2 text-xl font-semibold text-highlighted">
          {{ formatPrice(product.deposit) }} руб
        </p>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Итого
        </p>
        <p class="mt-2 text-xl font-semibold text-highlighted">
          {{ formatPrice(product.totalPrice) }} руб
        </p>
      </div>
    </div>

    <div
      v-if="product.rentalPoints.length"
      class="mt-5 border-t border-default pt-5"
    >
      <div class="space-y-2">
        <h2 class="text-base font-semibold text-highlighted">
          Остаток по пунктам проката
        </h2>

        <p class="text-sm text-muted">
          Выберите удобную точку получения и проверьте количество товара на месте.
        </p>
      </div>

      <div class="mt-4 grid gap-3">
        <div
          v-for="rentalPoint in product.rentalPoints"
          :key="rentalPoint.rentalPointId"
          class="flex items-start justify-between gap-4 rounded-2xl border border-default bg-neutral-50 p-4"
        >
          <p class="text-sm font-medium leading-6 text-highlighted">
            {{ rentalPoint.address }}
          </p>

          <span class="shrink-0 rounded-full bg-primary/8 px-3 py-1 text-sm font-medium text-primary">
            {{ rentalPoint.stockQuantity }} шт.
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
