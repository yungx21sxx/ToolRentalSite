<script lang="ts" setup>
import type {
  AdminSaleOrderTableMetaResponse,
  AdminSaleOrderTableRowResponse
} from '#shared/types/admin/response/sale-order-table.response'

import { formatPrice } from '~/common/utils/prices'
import { saleOrderStatusMap } from '../constants/sale-order-table'
import {
  formatDate,
  getCustomerInitials,
  getSaleOrderTypeLabel
} from '../utils/sale-order-display'

defineProps<{
  rows: AdminSaleOrderTableRowResponse[]
  page: number
  meta: AdminSaleOrderTableMetaResponse
}>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()
</script>

<template>
  <div class="min-w-0 space-y-4">
    <div
      v-if="!rows.length"
      class="rounded-2xl border border-default bg-default p-8 text-center text-sm text-muted shadow-sm"
    >
      Продажи не найдены
    </div>

    <div
      v-else
      class="grid w-full min-w-0 grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <article
        v-for="order in rows"
        :key="order.id"
        class="min-w-0 w-full overflow-hidden rounded-2xl border border-default bg-default p-4 shadow-sm sm:p-5"
      >
        <div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div class="flex min-w-0 max-w-full items-center gap-2">
            <span
              class="inline-flex min-w-0 max-w-full items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
              :class="saleOrderStatusMap[order.status].className"
            >
              <span class="truncate">
                {{ saleOrderStatusMap[order.status].label }}
              </span>
            </span>
            <span class="shrink-0 text-xs font-medium text-muted">
              #{{ order.id.slice(0, 8) }}
            </span>
          </div>

          <span class="text-xs font-medium text-muted">
            {{ formatDate(order.createdAt) }}
          </span>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-semibold text-primary"
          >
            {{ getCustomerInitials(order.userFullName) }}
          </div>

          <div class="min-w-0 space-y-0.5">
            <NuxtLink
              v-if="order.userId"
              :to="`/admin/users/${order.userId}`"
              class="block truncate text-base font-semibold text-primary hover:underline"
            >
              {{ order.userFullName }}
            </NuxtLink>
            <p
              v-else
              class="truncate text-base font-semibold text-highlighted"
            >
              {{ order.userFullName }}
            </p>
            <p class="truncate text-sm text-muted">
              {{ order.phone }}
            </p>
          </div>
        </div>

        <div class="mt-2 grid min-w-0 grid-cols-1 gap-3 border-t border-default pt-4 sm:grid-cols-2">
          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Тип
            </p>
            <p class="line-clamp-2 text-sm font-medium text-highlighted">
              {{ getSaleOrderTypeLabel(order.type) }}
            </p>
          </div>

          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              {{ order.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
            </p>
            <p class="line-clamp-2 break-words text-sm font-medium text-highlighted">
              {{
                order.type === 'Delivery'
                  ? order.deliveryAddress || 'Адрес не указан'
                  : order.pickupPointLabel
              }}
            </p>
          </div>
        </div>

        <div class="mt-2 space-y-1 border-t border-default pt-2">
          <p class="text-[11px] uppercase tracking-wide text-muted">
            Товары
          </p>
          <div
            v-if="order.products.length"
            class="space-y-1.5"
          >
            <div
              v-for="product in order.products"
              :key="`${order.id}-${product.productId}`"
              class="w-full min-w-0"
            >
              <NuxtLink
                :to="`/admin/product/${product.productId}`"
                class="block w-full min-w-0 truncate rounded-2xl bg-elevated px-3 py-2 text-sm text-primary transition-colors hover:bg-primary/5"
              >
                {{ product.productShortName }} × {{ product.quantity }}
              </NuxtLink>
            </div>
          </div>
          <p
            v-else
            class="break-words text-sm text-muted"
          >
            Товар не найден
          </p>
        </div>

        <div class="mt-2 flex min-w-0 flex-wrap items-end justify-between gap-3 border-t border-default pt-2">
          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Итого
            </p>
            <div
              v-if="order.saleAmount > 0"
              class="space-y-1"
            >
              <p class="text-sm font-medium text-muted line-through">
                {{ formatPrice(order.totalCost) }} ₽
              </p>
              <p class="text-[18px] font-semibold text-highlighted">
                {{ formatPrice(order.saleTotalCost) }} ₽
              </p>
              <p class="text-xs text-muted">
                Скидка {{ order.saleAmount }}%
              </p>
            </div>
            <p
              v-else
              class="text-[18px] font-semibold text-highlighted"
            >
              {{ formatPrice(order.totalCost) }} ₽
            </p>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-2 border-t border-default pt-4">
          <UButton
            :to="`/admin/sales/${order.id}`"
            color="neutral"
            variant="soft"
            size="xs"
            icon="i-lucide-square-pen"
            class="rounded-full"
          >
            Редактировать
          </UButton>
        </div>
      </article>
    </div>

    <div
      class="flex min-w-0 flex-col gap-3 rounded-2xl border border-default bg-default px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-sm text-muted">
        Страница {{ meta.page }} из {{ meta.pageCount }}
      </p>

      <div class="min-w-0 max-w-full overflow-x-auto">
        <UPagination
          :page="page"
          :items-per-page="meta.pageSize"
          :total="meta.total"
          @update:page="emit('update:page', $event)"
        />
      </div>
    </div>
  </div>
</template>
