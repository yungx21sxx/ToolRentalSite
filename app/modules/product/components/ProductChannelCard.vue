<script lang="ts" setup>
import type { ProductRentalPointAvailabilityResponse } from '#shared/types/client/response/product.response'

import { formatPrice } from '~/common/utils/prices'

defineProps<{
  title: string
  description: string
  priceLabel: string
  price: number
  priceSuffix: string
  stock: number
  pointsTitle: string
  points: ProductRentalPointAvailabilityResponse[]
  to: string
  action: string
  icon: string
}>()
</script>

<template>
  <div class="rounded-2xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="space-y-4">
      <div class="flex items-start gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UIcon
            :name="icon"
            class="size-5"
          />
        </span>
        <div class="min-w-0 space-y-1">
          <h2 class="text-xl font-semibold text-highlighted">
            {{ title }}
          </h2>
          <p class="text-sm text-muted">
            {{ description }}
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <div class="flex items-end justify-between gap-3">
          <span class="text-sm text-muted">{{ priceLabel }}</span>
          <span class="text-2xl font-semibold leading-none text-highlighted">
            {{ formatPrice(price) }}
            <span class="text-sm font-medium text-muted">{{ priceSuffix }}</span>
          </span>
        </div>
        <p class="mt-3 flex items-center gap-2 text-sm text-muted">
          <span
            class="size-1.5 shrink-0 rounded-full"
            :class="stock > 0 ? 'bg-[#76b82a]' : 'bg-error'"
          />
          <span>{{ stock > 0 ? `В наличии, ${stock} шт.` : 'Нет в наличии' }}</span>
        </p>

        <div
          v-if="points.length"
          class="mt-4 space-y-2 border-t border-default pt-4"
        >
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
            {{ pointsTitle }}
          </p>
          <div
            v-for="point in points"
            :key="point.rentalPointId"
            class="flex items-start justify-between gap-3"
          >
            <p class="min-w-0 text-sm font-medium leading-5 text-highlighted">
              {{ point.label }}
            </p>
            <p class="shrink-0 text-sm font-semibold text-highlighted">
              {{ point.stockQuantity }} шт.
            </p>
          </div>
        </div>
      </div>

      <UButton
        color="primary"
        size="md"
        :icon="icon"
        class="w-full justify-center rounded-2xl"
        :to="to"
      >
        {{ action }}
      </UButton>
    </div>
  </div>
</template>
