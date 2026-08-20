<script lang="ts" setup>
import type { CartResponseItem } from '#shared/types/client/response/cart.response'

import { computed } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

const props = defineProps<{
  item: CartResponseItem
  startDate: string | null
  endDate: string | null
  rentalPointId: string | null
}>()

const emit = defineEmits<{
  updateAmount: [number | null | undefined]
  remove: []
}>()

const productLink = computed(() => {
  return {
    path: `/product/${props.item.id}`,
    query: buildProductRouteQueryFromBookingQuery({
      amount: props.item.amount,
      startDate: props.startDate,
      endDate: props.endDate,
      rentalPointId: props.rentalPointId
    })
  }
})

const hasAvailableStock = computed(() => {
  return props.item.availableQuantity > 0
})

function handleUpdateAmount(value: number | null | undefined) {
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1

  emit(
    'updateAmount',
    hasAvailableStock.value
      ? Math.min(normalizedValue, props.item.availableQuantity)
      : 1
  )
}
</script>

<template>
  <article class="rounded-3xl border border-default bg-default p-3 shadow-sm sm:p-5">
    <div class="space-y-3 sm:space-y-4">
      <div class="flex flex-col gap-3 min-[421px]:flex-row min-[421px]:items-start">
        <NuxtLink
          :to="productLink"
          class="w-[100px] shrink-0 overflow-hidden rounded-2xl border border-default bg-neutral-50 max-[420px]:w-full max-[420px]:max-w-[180px]"
        >
          <img
            :src="item.photo || '/product-mock.png'"
            :alt="item.name"
            class="h-[100px] w-[100px] object-cover max-[420px]:h-[180px] max-[420px]:w-full sm:h-[120px] sm:w-[120px]"
            loading="lazy"
          >
        </NuxtLink>

        <div class="min-w-0 flex-1 space-y-3">
          <div class="min-w-0 space-y-2">
            <NuxtLink
              :to="productLink"
              class="block break-words text-base font-semibold text-highlighted sm:text-lg"
            >
              {{ item.name }}
            </NuxtLink>

            <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span
                class="inline-flex items-center gap-2"
                :class="item.isAvailable ? 'text-[#76b82a]' : 'text-error'"
              >
                <span class="size-2 rounded-full bg-current" />
                <span class="font-medium">
                  {{ item.isAvailable ? 'В наличии' : 'Нет в наличии' }}
                </span>
              </span>

              <span class="break-words text-muted">
                Артикул: {{ item.SKU }}
              </span>

              <span v-if="item.availableQuantity" class="break-words text-muted">
                Остаток: {{ item.availableQuantity }} шт.
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-3 sm:hidden">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-trash-2"
              class="rounded-2xl"
              aria-label="Удалить товар"
              @click="emit('remove')"
            >
              Удалить
            </UButton>
          </div>
        </div>

        <UButton
          color="neutral"
          variant="ghost"
          square
          icon="i-lucide-trash-2"
          class="hidden shrink-0 rounded-2xl sm:inline-flex"
          aria-label="Удалить товар"
          @click="emit('remove')"
        />
      </div>

      <div class="flex flex-col gap-3 border-t border-default pt-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div class="flex flex-wrap gap-x-5 gap-y-3">
          <div>
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Цена
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ formatPrice(item.dailyPrice) }} руб/сут
            </p>
          </div>

          <div>
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Залог
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ formatPrice(item.deposit) }} руб
            </p>
          </div>

          <div>
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Итого
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ formatPrice(item.totalPrice) }} руб
            </p>
          </div>
        </div>

        <div class="min-w-0 w-full sm:w-[170px]">
          <p class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">
            Количество
          </p>

          <UInputNumber
            :model-value="item.amount"
            :min="1"
            :max="hasAvailableStock ? item.availableQuantity : undefined"
            :step="1"
            orientation="horizontal"
            size="lg"
            class="max-w-full w-full"
            :disabled="!hasAvailableStock"
            @update:model-value="handleUpdateAmount"
          />
        </div>
      </div>
    </div>
  </article>
</template>
