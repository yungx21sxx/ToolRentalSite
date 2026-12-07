<script lang="ts" setup>
import type { AdminSaleOrderTableMetaResponse, AdminSaleOrderTableRowResponse } from '#shared/types/admin/response/sale-order-table.response'
import type { SaleOrderSortingStateItem } from '../constants/sale-order-sorting'

import { computed } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { adminSaleOrdersTableColumns, saleOrderStatusMap } from '../constants/sale-order-table'
import { formatDate, getSaleOrderTypeLabel } from '../utils/sale-order-display'

defineProps<{
  rows: AdminSaleOrderTableRowResponse[]
  pending: boolean
  page: number
  meta: AdminSaleOrderTableMetaResponse
}>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()

const sorting = defineModel<SaleOrderSortingStateItem[]>('sorting', { required: true })

const columns = computed(() => [...adminSaleOrdersTableColumns])
</script>

<template>
  <div class="min-w-0">
    <UTable
      v-model:sorting="sorting"
      :data="rows"
      :columns="columns"
      :loading="pending"
      :sorting-options="{ manualSorting: true }"
      empty="Продажи не найдены"
      class="w-full"
    >
      <template #createdAt-cell="{ row }">
        <div class="min-w-[140px] text-sm text-highlighted">
          {{ formatDate(row.original.createdAt) }}
        </div>
      </template>

      <template #userFullName-cell="{ row }">
        <div class="min-w-[220px]">
          <NuxtLink
            v-if="row.original.userId"
            :to="`/admin/users/${row.original.userId}`"
            class="font-medium text-primary hover:underline"
          >
            {{ row.original.userFullName }}
          </NuxtLink>
          <span
            v-else
            class="font-medium text-highlighted"
          >
            {{ row.original.userFullName }}
          </span>
        </div>
      </template>

      <template #phone-cell="{ row }">
        <span class="text-sm text-highlighted">
          {{ row.original.phone }}
        </span>
      </template>

      <template #type-cell="{ row }">
        <div class="min-w-[120px] text-sm text-highlighted">
          {{ getSaleOrderTypeLabel(row.original.type) }}
        </div>
      </template>

      <template #pickupPointLabel-cell="{ row }">
        <div class="min-w-[240px] space-y-1">
          <div class="text-sm font-medium text-highlighted">
            {{ row.original.type === 'Delivery' ? (row.original.deliveryAddress || 'Адрес не указан') : row.original.pickupPointLabel }}
          </div>
          <div class="text-xs text-muted">
            {{ row.original.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
          </div>
        </div>
      </template>

      <template #status-cell="{ row }">
        <span
          class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
          :class="saleOrderStatusMap[row.original.status].className"
        >
          {{ saleOrderStatusMap[row.original.status].label }}
        </span>
      </template>

      <template #totalCost-cell="{ row }">
        <div class="min-w-[180px] text-sm">
          <div
            v-if="row.original.saleAmount > 0"
            class="flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <span class="font-medium text-muted line-through">
              {{ formatPrice(row.original.totalCost) }} ₽
            </span>
            <span class="font-semibold text-highlighted">
              {{ formatPrice(row.original.saleTotalCost) }} ₽
            </span>
            <span class="text-xs text-muted">
              (−{{ row.original.saleAmount }}%)
            </span>
          </div>
          <div
            v-else
            class="font-medium text-highlighted"
          >
            {{ formatPrice(row.original.totalCost) }} ₽
          </div>
        </div>
      </template>

      <template #products-cell="{ row }">
        <div class="min-w-[240px] space-y-1">
          <div
            v-for="product in row.original.products"
            :key="`${row.original.id}-${product.productId}`"
          >
            <NuxtLink
              :to="`/admin/product/${product.productId}`"
              class="text-sm text-primary hover:underline"
            >
              {{ product.productShortName }}
            </NuxtLink>
            <span class="text-sm text-muted">
              × {{ product.quantity }}
            </span>
          </div>
          <span
            v-if="!row.original.products.length"
            class="text-sm text-muted"
          >
            Товар не найден
          </span>
        </div>
      </template>

      <template #actions-cell="{ row }">
        <div class="flex justify-end">
          <UButton
            :to="`/admin/sales/${row.original.id}`"
            color="neutral"
            variant="ghost"
            size="sm"
          >
            Редактировать
          </UButton>
        </div>
      </template>
    </UTable>

    <div class="flex flex-col gap-3 border-t border-default px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm text-muted">
        Страница {{ meta.page }} из {{ meta.pageCount }}
      </p>

      <UPagination
        :page="page"
        :items-per-page="meta.pageSize"
        :total="meta.total"
        @update:page="emit('update:page', $event)"
      />
    </div>
  </div>
</template>
