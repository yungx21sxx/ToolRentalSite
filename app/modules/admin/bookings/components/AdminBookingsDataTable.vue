<script lang="ts" setup>
import type { AdminBookingTableMetaResponse, AdminBookingTableRowResponse } from '#shared/types/admin/response/booking-table.response'
import type { BookingSortingStateItem } from '../constants/booking-sorting'

import { computed } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { adminBookingsTableColumns, bookingStatusMap } from '../constants/booking-table'
import { formatDate, getBookingTypeLabel } from '../utils/booking-display'

defineProps<{
  rows: AdminBookingTableRowResponse[]
  pending: boolean
  page: number
  meta: AdminBookingTableMetaResponse
  generatingBookingId: string | null
}>()

const emit = defineEmits<{
  'generateContract': [booking: AdminBookingTableRowResponse]
  'update:page': [page: number]
}>()

const sorting = defineModel<BookingSortingStateItem[]>('sorting', { required: true })

const columns = computed(() => [...adminBookingsTableColumns])
</script>

<template>
  <div class="rounded-3xl border border-default bg-default shadow-sm">
    <UTable
      v-model:sorting="sorting"
      :data="rows"
      :columns="columns"
      :loading="pending"
      :sorting-options="{ manualSorting: true }"
      empty="Брони не найдены"
      class="w-full"
    >
      <template #createdAt-cell="{ row }">
        <div class="min-w-[140px] text-sm text-highlighted">
          {{ formatDate(row.original.createdAt) }}
        </div>
      </template>

      <template #startDate-cell="{ row }">
        <div class="min-w-[140px] text-sm text-highlighted">
          {{ formatDate(row.original.startDate) }}
        </div>
      </template>

      <template #endDate-cell="{ row }">
        <div class="min-w-[140px] text-sm text-highlighted">
          {{ formatDate(row.original.endDate) }}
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
          {{ getBookingTypeLabel(row.original.type) }}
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
          :class="bookingStatusMap[row.original.status].className"
        >
          {{ bookingStatusMap[row.original.status].label }}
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

      <template #deposit-cell="{ row }">
        <div class="min-w-[120px] text-sm font-medium text-highlighted">
          {{ formatPrice(row.original.deposit) }} ₽
        </div>
      </template>

      <template #closeDate-cell="{ row }">
        <div
          v-if="row.original.closeDate"
          class="min-w-[140px] text-sm text-highlighted"
        >
          {{ formatDate(row.original.closeDate) }}
        </div>
        <span
          v-else
          class="text-sm text-muted"
        >
          Не закрыта
        </span>
      </template>

      <template #productShortName-cell="{ row }">
        <div class="min-w-[240px] space-y-1">
          <div
            v-if="row.original.products.length"
            class="space-y-1"
          >
            <div
              v-for="product in row.original.products"
              :key="`${row.original.id}-${product.productId}`"
            >
              <NuxtLink
                :to="`/product/${product.productId}`"
                class="text-sm text-primary hover:underline"
              >
                {{ product.productShortName }}
              </NuxtLink>
            </div>
          </div>
          <span
            v-else
            class="text-sm text-muted"
          >
            {{ row.original.productShortName }}
          </span>

          <div
            v-if="row.original.extraServices.length"
            class="pt-1"
          >
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Услуги
            </p>
            <div class="mt-1 space-y-1">
              <div
                v-for="(service, serviceIndex) in row.original.extraServices"
                :key="`${row.original.id}-service-${serviceIndex}`"
                class="text-sm text-highlighted"
              >
                {{ service.name }} - {{ formatPrice(service.price) }} ₽
              </div>
            </div>
          </div>
        </div>
      </template>

      <template #actions-cell="{ row }">
        <div class="flex justify-end gap-1">
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-file-text"
            square
            :loading="generatingBookingId === row.original.id"
            title="Скачать договор"
            @click="emit('generateContract', row.original)"
          >
            Договор
          </UButton>
          <UButton
            :to="`/admin/bookings/${row.original.id}`"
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
