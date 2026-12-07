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
  <article class="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-secondary-900/8">
    <div class="flex items-start gap-3 p-3 sm:gap-4 sm:p-4">
      <NuxtLink
        :to="productLink"
      >
        <img
          v-if="item.photo"
          :src="item.photo"
          :alt="item.name"
          class="object-contain p-1.5 size-[4.75rem]"
          loading="lazy"
        >
        <div
          v-else
          class="flex flex-col items-center justify-center gap-1 text-muted"
        >
          <UIcon
            name="i-lucide-image"
            class="size-5"
          />
          <span class="text-[10px] font-medium leading-none">нет фото</span>
        </div>
      </NuxtLink>

      <div class="min-w-0 flex-1 pt-0.5">
        <div class="flex items-start gap-2">
          <NuxtLink
            :to="productLink"
            class="min-w-0 flex-1 break-words text-[15px] font-semibold leading-5 tracking-tight text-secondary-950 transition-colors hover:text-primary sm:text-lg sm:leading-6"
          >
            {{ item.name }}
          </NuxtLink>

          <UButton
            color="neutral"
            variant="ghost"
            square
            icon="i-lucide-trash-2"
            class="size-8 min-h-0 shrink-0 rounded-full p-0 text-secondary-500 hover:bg-secondary-100 hover:text-secondary-900"
            aria-label="Удалить товар"
            @click="emit('remove')"
          />
        </div>

        <p
          v-if="item.SKU"
          class="mt-1 text-xs text-secondary-500"
        >
          {{ item.SKU }}
        </p>

        <p
          class="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium"
          :class="item.isAvailable ? 'bg-success/10 text-success' : 'bg-error/10 text-error'"
        >
          <span class="size-1.5 shrink-0 rounded-full bg-current" />
          <span class="min-w-0 break-words">{{ availabilityLabel }}</span>
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-secondary-900/6 px-3 py-3 text-sm text-secondary-600 sm:px-4">
      <template v-if="saleItem">
        <span>
          <span class="font-semibold text-secondary-950">{{ formatPrice(saleItem.salePrice) }}</span>
          руб
        </span>
        <span class="text-secondary-300" aria-hidden="true">·</span>
        <span>остаток {{ saleItem.saleStock }} шт.</span>
      </template>

      <template v-else-if="rentItem">
        <span>
          <span class="font-semibold text-secondary-950">{{ formatPrice(rentItem.dailyPrice) }}</span>
          руб/сут
        </span>
        <span class="text-secondary-300" aria-hidden="true">·</span>
        <span>{{ rentItem.rentalDays }} сут.</span>
        <span class="text-secondary-300" aria-hidden="true">·</span>
        <span>залог {{ formatPrice(rentItem.deposit) }} руб</span>
      </template>
    </div>

    <div class="mt-auto flex items-center justify-between gap-4 bg-neutral-50 px-3 py-3 sm:px-4">
      <UInputNumber
        :model-value="item.amount"
        :min="1"
        :max="quantityMax"
        :disabled="Boolean(saleItem && saleItem.saleStock < 1)"
        :step="1"
        orientation="horizontal"
        size="sm"
        class="w-32 shrink-0"
        aria-label="Количество"
        @update:model-value="handleUpdateAmount"
      />

      <div class="min-w-0 text-right">
        <p class="text-xs text-secondary-500">
          Итого
        </p>
        <p class="mt-0.5 text-xl font-semibold tabular-nums tracking-tight text-secondary-950">
          {{ formatPrice(item.totalPrice) }}
          <span class="text-sm font-medium text-secondary-500">руб</span>
        </p>
      </div>
    </div>
  </article>
</template>
