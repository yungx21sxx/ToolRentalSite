<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CartResponseItem } from '#shared/types/client/response/cart.response'
import type { ShopCartResponseItem } from '#shared/types/client/response/shop-cart.response'

import { computed } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

const props = defineProps<{
  item: CartResponseItem | ShopCartResponseItem
  mode?: 'rent' | 'sale'
  orderType?: OrderType
  startDate?: string | null
  endDate?: string | null
  rentalPointId?: string | null
}>()

const emit = defineEmits<{
  updateAmount: [number | null | undefined]
  remove: []
}>()

const isSale = computed(() => props.mode === 'sale')
const saleItem = computed(() => isSale.value ? props.item as ShopCartResponseItem : null)
const rentItem = computed(() => isSale.value ? null : props.item as CartResponseItem)

const productLink = computed(() => {
  if (saleItem.value) {
    return {
      path: `/shop/product/${saleItem.value.id}`
    }
  }

  return {
    path: `/product/${props.item.id}`,
    query: buildProductRouteQueryFromBookingQuery({
      orderType: props.orderType ?? 'self-pickup',
      amount: props.item.amount,
      startDate: props.startDate ?? null,
      endDate: props.endDate ?? null,
      rentalPointId: props.rentalPointId ?? null
    })
  }
})

const quantityMax = computed(() => {
  if (!saleItem.value || saleItem.value.saleStock < 1) {
    return undefined
  }

  return saleItem.value.saleStock
})

const availabilityLabel = computed(() => {
  if (isSale.value) {
    return props.item.isAvailable ? 'В наличии' : 'Нет в наличии'
  }

  return props.item.isAvailable ? 'Есть в выбранном пункте' : 'Нет в выбранном пункте'
})

function handleUpdateAmount(value: number | null | undefined) {
  const normalizedValue = value && value > 0 ? Math.floor(value) : 1

  emit('updateAmount', normalizedValue)
}
</script>

<template>
  <article class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="flex gap-3 sm:gap-4">
      <NuxtLink
        :to="productLink"
        class="size-20 shrink-0 overflow-hidden rounded-2xl sm:size-24"
      >
        <img
          v-if="item.photo"
          :src="item.photo"
          :alt="item.name"
          class="size-full object-contain"
          loading="lazy"
        >
        <div
          v-else
          class="relative flex size-full flex-col items-center justify-center gap-1 overflow-hidden bg-[#f7f4f2]"
        >
          <div class="absolute size-10 rounded-full bg-primary/15 blur-xl" />
          <div class="relative flex size-8 items-center justify-center rounded-xl border border-primary/15 bg-white/90 shadow-sm">
            <UIcon
              name="i-lucide-image"
              class="size-4 text-primary"
            />
          </div>
          <span class="relative text-[10px] font-medium leading-none text-muted">нет фото</span>
        </div>
      </NuxtLink>

      <div class="flex min-w-0 flex-1 flex-col gap-4">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <NuxtLink
              :to="productLink"
              class="block break-words text-base font-semibold text-highlighted transition-colors hover:text-primary sm:text-lg"
            >
              {{ item.name }}
            </NuxtLink>
            <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span
                class="inline-flex items-center gap-1.5 font-medium"
                :class="item.isAvailable ? 'text-[#76b82a]' : 'text-error'"
              >
                <span class="size-1.5 shrink-0 rounded-full bg-current" />
                {{ availabilityLabel }}
              </span>
              <span
                v-if="item.SKU"
                class="text-muted"
              >
                Артикул: {{ item.SKU }}
              </span>
            </div>
          </div>

          <UButton
            color="neutral"
            variant="ghost"
            square
            icon="i-lucide-trash-2"
            class="shrink-0 rounded-2xl"
            aria-label="Удалить товар"
            @click="emit('remove')"
          />
        </div>

        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div class="flex flex-wrap gap-x-6 gap-y-3">
            <div v-if="saleItem">
              <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                Цена
              </p>
              <p class="mt-1 text-sm font-semibold text-highlighted">
                {{ formatPrice(saleItem.salePrice) }} руб
              </p>
            </div>
            <div v-if="saleItem">
              <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                Остаток
              </p>
              <p class="mt-1 text-sm font-semibold text-highlighted">
                {{ saleItem.saleStock }} шт.
              </p>
            </div>

            <template v-else-if="rentItem">
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Сутки
                </p>
                <p class="mt-1 text-sm font-semibold text-highlighted">
                  {{ formatPrice(rentItem.dailyPrice) }} руб
                </p>
              </div>
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Срок
                </p>
                <p class="mt-1 text-sm font-semibold text-highlighted">
                  {{ rentItem.rentalDays }} сут.
                </p>
              </div>
              <div>
                <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Залог
                </p>
                <p class="mt-1 text-sm font-semibold text-highlighted">
                  {{ formatPrice(rentItem.deposit) }} руб
                </p>
              </div>
            </template>
          </div>

          <div class="flex items-end justify-between gap-4 sm:justify-end">
            <div class="w-36">
              <p class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">
                Количество
              </p>
              <UInputNumber
                :model-value="item.amount"
                :min="1"
                :max="quantityMax"
                :disabled="Boolean(saleItem && saleItem.saleStock < 1)"
                :step="1"
                orientation="horizontal"
                size="lg"
                class="w-full"
                @update:model-value="handleUpdateAmount"
              />
            </div>

            <div class="text-right">
              <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                Итого
              </p>
              <p class="mt-1 text-xl font-semibold leading-none text-highlighted">
                {{ formatPrice(item.totalPrice) }}
                <span class="text-sm font-medium text-muted">руб</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>
