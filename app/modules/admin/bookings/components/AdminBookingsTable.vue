<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, watch } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { fetchAdminBookingsTable } from '../api/bookings.api'
import {
  ADMIN_BOOKINGS_TABLE_KEY,
  adminBookingsTableColumns,
  bookingStatusMap,
  bookingStatusOptions,
  pageSizeOptions
} from '../constants/booking-table'
import { useAdminBookingsTableStore } from '../stores/bookings-table'

const bookingsTableStore = useAdminBookingsTableStore()

const {
  page,
  startDate,
  endDate,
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
} = storeToRefs(bookingsTableStore)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_BOOKINGS_TABLE_KEY,
  () => fetchAdminBookingsTable(requestBody.value),
  {
    watch: [requestBody]
  }
)

const columns = computed(() => [...adminBookingsTableColumns])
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
      bookingsTableStore.updateFilterOptions(filters)
    }
  },
  {
    immediate: true
  }
)

watch(
  () => meta.value.pageCount,
  pageCount => bookingsTableStore.syncPageWithinBounds(pageCount)
)

onBeforeUnmount(() => {
  bookingsTableStore.dispose()
})

function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(value))
}

function onDateChange(type: 'start' | 'end', value: string | number) {
  const normalizedValue = String(value ?? '').trim() || null

  if (type === 'start') {
    bookingsTableStore.setStartDate(normalizedValue)
    return
  }

  bookingsTableStore.setEndDate(normalizedValue)
}
</script>

<template>
  <section class="space-y-6">
    <div class="space-y-2">
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Брони
      </h2>
      <p class="text-sm text-muted">
        Таблица работает с серверной пагинацией и фильтрами по датам, статусу, категории, подкатегории и пункту выдачи.
      </p>
      <UButton
        to="/admin/bookings/create"
        icon="i-lucide-plus"
        class="justify-center rounded-2xl mt-4"
      >
        Создать бронь
      </UButton>
    </div>

    <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
      <div class="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        <UFormField label="Дата начала от">
          <UInput
            :model-value="startDate ?? ''"
            type="date"
            class="w-full"
            @update:model-value="onDateChange('start', $event)"
          />
        </UFormField>

        <UFormField label="Дата конца до">
          <UInput
            :model-value="endDate ?? ''"
            type="date"
            class="w-full"
            @update:model-value="onDateChange('end', $event)"
          />
        </UFormField>

        <UFormField label="Статус">
          <USelect
            v-model="statusModel"
            :items="bookingStatusOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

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
            @click="bookingsTableStore.resetFilters"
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
            Не удалось загрузить брони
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
        :columns="columns"
        :loading="pending"
        :sorting-options="{ manualSorting: true }"
        empty="Брони не найдены"
        class="w-full"
      >
        <template #createdAt-cell="{ row }">
          <div class="min-w-[110px] text-sm text-highlighted">
            {{ formatDate(row.original.createdAt) }}
          </div>
        </template>

        <template #startDate-cell="{ row }">
          <div class="min-w-[110px] text-sm text-highlighted">
            {{ formatDate(row.original.startDate) }}
          </div>
        </template>

        <template #endDate-cell="{ row }">
          <div class="min-w-[110px] text-sm text-highlighted">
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

        <template #pickupPointLabel-cell="{ row }">
          <div class="min-w-[220px] text-sm text-highlighted">
            {{ row.original.pickupPointLabel }}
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
          <div class="min-w-[140px] text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.totalCost) }} ₽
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
            class="min-w-[120px] text-sm text-highlighted"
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
          </div>
        </template>

        <template #actions-cell="{ row }">
          <div class="flex justify-end">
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
          @update:page="bookingsTableStore.setPage"
        />
      </div>
    </div>
  </section>
</template>
