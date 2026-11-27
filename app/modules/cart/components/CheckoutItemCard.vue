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
</script>

<template>
  <article class="rounded-3xl border border-default bg-default p-3 shadow-sm sm:p-5">
    <div class="space-y-3 sm:space-y-4">
      <div class="flex items-stretch gap-3">
        <NuxtLink
          :to="productLink"
          class="w-[96px] shrink-0 self-stretch overflow-hidden rounded-2xl border border-default bg-neutral-50 sm:w-[120px]"
        >
          <img
            v-if="item.photo"
            :src="item.photo"
            :alt="item.name"
            class="h-full w-full object-cover"
            loading="lazy"
          >
          <div
            v-else
            class="relative flex h-full min-h-24 w-full flex-col items-center justify-center gap-1 overflow-hidden bg-[#f7f4f2]"
          >
            <div class="absolute size-16 rounded-full bg-primary/15 blur-2xl" />
            <div class="relative flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-white/90 shadow-sm">
              <UIcon
                name="i-lucide-image"
                class="size-5 text-primary"
              />
            </div>
            <span class="relative text-[10px] font-medium text-muted">нет фото</span>
          </div>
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
                  {{ item.isAvailable ? (isSale ? 'В наличии' : 'Есть в выбранном пункте') : (isSale ? 'Нет в наличии' : 'Нет в выбранном пункте') }}
                </span>
              </span>

              <span class="break-words text-muted">
                Артикул: {{ item.SKU }}
              </span>

              <span
                v-if="saleItem"
                class="break-words text-muted"
              >
                Остаток: {{ saleItem.saleStock }} шт.
              </span>
              <span
                v-else-if="rentItem"
                class="break-words text-muted"
              >
                Остаток: {{ rentItem.availableQuantity }} шт.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-3 border-t border-default pt-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div class="flex flex-wrap gap-x-5 gap-y-3">
          <div>
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Количество
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ item.amount }} шт.
            </p>
          </div>

          <div v-if="saleItem">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Цена
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ formatPrice(saleItem.salePrice) }} руб
            </p>
          </div>

          <template v-else-if="rentItem">
            <div>
              <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                Цена
              </p>
              <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
                {{ formatPrice(rentItem.dailyPrice) }} руб/сут
              </p>
            </div>

            <div>
              <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                Залог
              </p>
              <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
                {{ formatPrice(rentItem.deposit) }} руб
              </p>
            </div>
          </template>

          <div>
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Итого
            </p>
            <p class="mt-1 text-sm font-semibold text-highlighted sm:text-base">
              {{ formatPrice(item.totalPrice) }} руб
            </p>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>
