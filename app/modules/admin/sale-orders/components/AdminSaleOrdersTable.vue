<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, watch } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { fetchAdminSaleOrdersTable } from '../api/sale-orders.api'
import {
  ADMIN_SALE_ORDERS_TABLE_KEY,
  adminSaleOrdersTableColumns,
  pageSizeOptions,
  saleOrderStatusMap,
  saleOrderStatusOptions
} from '../constants/sale-order-table'
import { useAdminSaleOrdersTableStore } from '../stores/sale-orders-table'

const saleOrdersTableStore = useAdminSaleOrdersTableStore()

const {
  page,
  requestBody,
  hasActiveFilters,
  categoryOptions,
  subcategoryOptions,
  rentalPointOptions,
  sortingModel,
  statusModel,
  categoryModel,
  subcategoryModel,
  rentalPointModel,
  pageSizeModel
} = storeToRefs(saleOrdersTableStore)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_SALE_ORDERS_TABLE_KEY,
  () => fetchAdminSaleOrdersTable(requestBody.value),
  {
    watch: [requestBody]
  }
)

const rows = computed(() => data.value?.items ?? [])
const meta = computed(() => {
  return data.value?.meta ?? {
    page: page.value,
    pageSize: pageSizeModel.value,
    total: 0,
    pageCount: 1
  }
})

watch(
  () => data.value?.filters,
  (filters) => {
    if (filters) {
      saleOrdersTableStore.updateFilterOptions(filters)
    }
  },
  {
    immediate: true
  }
)

watch(
  () => meta.value.pageCount,
  pageCount => saleOrdersTableStore.syncPageWithinBounds(pageCount)
)

function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function getTypeLabel(type: 'Delivery' | 'SelfPickup') {
  return type === 'Delivery' ? 'Доставка' : 'Самовывоз'
}
</script>

<template>
  <section class="space-y-6">
    <div class="space-y-2">
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Продажи
      </h2>
      <p class="text-sm text-muted">
        Заказы магазина с фильтрами по категории, подкатегории, пункту выдачи и статусу.
      </p>
      <UButton
        to="/admin/sales/create"
        icon="i-lucide-plus"
        class="mt-4 justify-center rounded-2xl"
      >
        Создать продажу
      </UButton>
    </div>

    <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <UFormField label="Категория">
          <USelect
            v-model="categoryModel"
            :items="categoryOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Подкатегория">
          <USelect
            v-model="subcategoryModel"
            :items="subcategoryOptions"
            value-key="value"
            label-key="label"
            class="w-full"
            :disabled="subcategoryOptions.length <= 1"
          />
        </UFormField>

        <UFormField label="Пункт выдачи">
          <USelect
            v-model="rentalPointModel"
            :items="rentalPointOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Статус">
          <USelect
            v-model="statusModel"
            :items="saleOrderStatusOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="На странице">
          <USelect
            v-model="pageSizeModel"
            :items="pageSizeOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>
      </div>

      <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-muted">
          Найдено: <span class="font-medium text-highlighted">{{ meta.total }}</span>
        </p>

        <div class="flex flex-wrap gap-2">
          <UButton
            color="neutral"
            variant="outline"
            :disabled="pending"
            @click="refresh()"
          >
            Обновить
          </UButton>

          <UButton
            color="neutral"
            variant="ghost"
            :disabled="!hasActiveFilters"
            @click="saleOrdersTableStore.resetFilters"
          >
            Сбросить
          </UButton>
        </div>
      </div>
    </div>

    <div
      v-if="error"
      class="rounded-3xl border border-error/30 bg-error/5 p-5"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Не удалось загрузить продажи
          </h3>
          <p class="text-sm text-muted">
            Попробуйте обновить список ещё раз.
          </p>
        </div>

        <UButton
          color="neutral"
          variant="outline"
          @click="refresh()"
        >
          Повторить
        </UButton>
      </div>
    </div>

    <div
      v-else
      class="rounded-3xl border border-default bg-default shadow-sm"
    >
      <UTable
        v-model:sorting="sortingModel"
        :data="rows"
        :columns="adminSaleOrdersTableColumns"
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
            {{ getTypeLabel(row.original.type) }}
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
          @update:page="saleOrdersTableStore.setPage"
        />
      </div>
    </div>
  </section>
</template>
