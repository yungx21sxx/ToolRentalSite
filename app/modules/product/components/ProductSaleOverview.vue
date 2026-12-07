<script lang="ts" setup>
import type { ShopProductResponse } from '#shared/types/client/response/shop-product.response'

import { formatPrice } from '~/common/utils/prices'

defineProps<{
  product: ShopProductResponse
}>()
</script>

<template>
  <div
    v-if="product.forSale && (product.salePoints.length || product.forRent)"
    class="rounded-2xl border border-default bg-default p-5 sm:p-6"
  >
    <div v-if="product.forSale && product.salePoints.length">
      <div class="space-y-2">
        <h2 class="text-base font-semibold text-highlighted">
          Где купить
        </h2>
        <p class="text-sm text-muted">
          Остаток продажи по пунктам выдачи.
        </p>
      </div>

      <div class="mt-4 grid gap-3">
        <div
          v-for="rentalPoint in product.salePoints"
          :key="rentalPoint.rentalPointId"
          class="flex items-center justify-between gap-4 rounded-2xl border border-default bg-neutral-50 p-4"
        >
          <p class="text-sm font-medium leading-6 text-highlighted">
            {{ rentalPoint.label }}
          </p>
          <p class="shrink-0 text-sm font-semibold text-highlighted">
            {{ rentalPoint.stockQuantity }} шт.
          </p>
        </div>
      </div>
    </div>

    <div
      v-if="product.forSale && product.forRent"
      class="border-t border-default pt-5"
      :class="product.salePoints.length ? 'mt-5' : ''"
    >
      <div class="flex flex-col gap-4 rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div class="min-w-0 space-y-3">
          <div class="flex items-center gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                name="i-lucide-calendar-days"
                class="size-5"
              />
            </span>
            <div class="min-w-0">
              <p class="text-xs font-medium uppercase tracking-wide text-primary">
                Можно взять в аренду
              </p>
              <p class="mt-1 text-2xl font-semibold leading-none text-highlighted">
                {{ formatPrice(product.dailyPrice) }}
                <span class="text-sm font-medium text-muted">руб/сут</span>
              </p>
            </div>
          </div>

          <p class="flex items-center gap-2 text-sm text-muted">
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="product.rentStock > 0 ? 'bg-[#76b82a]' : 'bg-error'"
            />
            <span class="whitespace-nowrap">
              {{ product.rentStock > 0 ? `В наличии, ${product.rentStock} шт.` : 'Нет в наличии' }}
            </span>
          </p>

          <div
            v-if="product.rentalPoints.length"
            class="space-y-1.5"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Где взять
            </p>
            <ul class="space-y-1">
              <li
                v-for="rentalPoint in product.rentalPoints"
                :key="rentalPoint.rentalPointId"
                class="flex items-start gap-2 text-sm text-muted"
              >
                <UIcon
                  name="i-lucide-map-pin"
                  class="mt-0.5 size-4 shrink-0 text-primary"
                />
                <span class="min-w-0 leading-5">{{ rentalPoint.label }}</span>
              </li>
            </ul>
          </div>
        </div>

        <UButton
          color="primary"
          size="md"
          icon="i-lucide-arrow-up-right"
          class="w-full shrink-0 justify-center rounded-2xl sm:w-auto"
          :to="`/product/${product.id}`"
        >
          В аренду
        </UButton>
      </div>
    </div>
  </div>
</template>
