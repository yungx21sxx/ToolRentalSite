<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CartResponseItem } from '#shared/types/client/response/cart.response'

import { computed } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

const props = defineProps<{
  item: CartResponseItem
  orderType: OrderType
  startDate: string | null
  endDate: string | null
  rentalPointId: string | null
}>()

const productLink = computed(() => {
  return {
    path: `/product/${props.item.id}`,
    query: buildProductRouteQueryFromBookingQuery({
      orderType: props.orderType,
      amount: props.item.amount,
      startDate: props.startDate,
      endDate: props.endDate,
      rentalPointId: props.rentalPointId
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
            :src="item.photo || '/product-mock.png'"
            :alt="item.name"
            class="h-full w-full object-cover"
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
                  {{ item.isAvailable ? 'Доступен для заявки' : 'Недоступен для заявки' }}
                </span>
              </span>

              <span class="break-words text-muted">
                Артикул: {{ item.SKU }}
              </span>

              <span class="break-words text-muted">
                Остаток: {{ item.availableQuantity }} шт.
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
      </div>
    </div>
  </article>
</template>
