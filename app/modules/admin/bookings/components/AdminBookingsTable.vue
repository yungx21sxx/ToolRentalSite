<script lang="ts" setup>
import type { BookingsTableSortField } from '#shared/types/admin/dto/bookings-table-fetch.dto'

import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { fetchAdminBookingsTable } from '../api/bookings.api'
import { useBookingContractPdf } from '../composables/useBookingContractPdf'
import {
  ADMIN_BOOKINGS_TABLE_KEY,
  adminBookingsTableColumns,
  bookingStatusMap,
  bookingStatusOptions,
  pageSizeOptions
} from '../constants/booking-table'
import { useAdminBookingsTableStore } from '../stores/bookings-table'
import BookingContractDocument from './BookingContractDocument.vue'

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
  typeModel,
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
const viewMode = ref<'table' | 'list'>('table')
const {
  contractRootRef,
  activeContractDocument,
  generatingBookingId,
  generateContractPdf
} = useBookingContractPdf()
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
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function formatShortDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit'
  }).format(new Date(value))
}

function getBookingTypeLabel(type: 'Delivery' | 'SelfPickup') {
  return type === 'Delivery' ? 'Доставка' : 'Самовывоз'
}

function getCustomerInitials(fullName: string) {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!parts.length) {
    return '??'
  }

  return parts.map(part => part[0]?.toUpperCase() ?? '').join('')
}

function getReturnLabel(value: string) {
  const target = new Date(value)
  const now = new Date()

  const targetDate = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffInDays = Math.round((targetDate.getTime() - currentDate.getTime()) / 86400000)

  if (diffInDays === 0) {
    return 'возврат сегодня'
  }

  if (diffInDays === 1) {
    return 'возврат завтра'
  }

  if (diffInDays === -1) {
    return 'возврат вчера'
  }

  return `возврат ${formatShortDate(value)}`
}

interface SortingStateItem {
  id: BookingsTableSortField
  desc: boolean
}

interface SortingPresetOption {
  label: string
  value: string
  sorting: SortingStateItem[]
}

const viewItems = [
  {
    label: 'Таблица',
    value: 'table',
    icon: 'i-lucide-table-properties'
  },
  {
    label: 'Список',
    value: 'list',
    icon: 'i-lucide-layout-list'
  }
]

const sortingOptions: SortingPresetOption[] = [
  {
    label: 'Сначала новые',
    value: 'createdAt-desc',
    sorting: [
      { id: 'createdAt', desc: true },
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false }
    ]
  },
  {
    label: 'Сначала старые',
    value: 'createdAt-asc',
    sorting: [
      { id: 'createdAt', desc: false },
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false }
    ]
  },
  {
    label: 'Дата начала: по возрастанию',
    value: 'startDate-asc',
    sorting: [
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата начала: по убыванию',
    value: 'startDate-desc',
    sorting: [
      { id: 'startDate', desc: true },
      { id: 'endDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата конца: по возрастанию',
    value: 'endDate-asc',
    sorting: [
      { id: 'endDate', desc: false },
      { id: 'startDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата конца: по убыванию',
    value: 'endDate-desc',
    sorting: [
      { id: 'endDate', desc: true },
      { id: 'startDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  }
]

const bookingTypeOptions = [
  { label: 'Все типы', value: 'all' },
  { label: 'Самовывоз', value: 'SelfPickup' },
  { label: 'Доставка', value: 'Delivery' }
]

const listSortingModel = computed({
  get() {
    const currentSorting = JSON.stringify(sortingModel.value)

    return sortingOptions.find(option => JSON.stringify(option.sorting) === currentSorting)?.value
      ?? sortingOptions[0]?.value
      ?? undefined
  },
  set(value: string | number | null) {
    if (typeof value !== 'string') {
      return
    }

    const selectedOption = sortingOptions.find(option => option.value === value)

    if (!selectedOption) {
      return
    }

    sortingModel.value = selectedOption.sorting.map(item => ({ ...item }))
  }
})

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

        <UFormField label="Тип заказа">
          <USelect
            v-model="typeModel"
            :items="bookingTypeOptions"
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
      class="space-y-4"
    >
      <div class="flex flex-col gap-3 rounded-3xl border border-default bg-default p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <UTabs
          v-model="viewMode"
          :items="viewItems"
          value-key="value"
          class="w-full sm:w-auto"
          :content="false"
        />

        <UFormField
          v-if="viewMode === 'list'"
          label="Сортировка"
          class="w-full sm:max-w-xs"
        >
          <USelect
            v-model="listSortingModel"
            :items="sortingOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>
      </div>

      <div
        v-if="viewMode === 'table'"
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
                @click="generateContractPdf(row.original)"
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
            @update:page="bookingsTableStore.setPage"
          />
        </div>
      </div>

      <div
        v-else
        class="space-y-4"
      >
        <div
          v-if="!rows.length"
          class="rounded-3xl border border-default bg-default p-8 text-center text-sm text-muted shadow-sm"
        >
          Брони не найдены
        </div>

        <div
          v-else
          class="grid gap-4 lg:grid-cols-2"
        >
          <article
            v-for="booking in rows"
            :key="booking.id"
            class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-2">
                <span
                  class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
                  :class="bookingStatusMap[booking.status].className"
                >
                  {{ bookingStatusMap[booking.status].label }}
                </span>
                <span class="truncate text-xs font-medium text-muted">
                  #{{ booking.id.slice(0, 8) }}
                </span>
              </div>

              <div class="flex items-center gap-2">
                <span class="text-right text-xs font-medium text-muted">
                  {{ getReturnLabel(booking.endDate) }}
                </span>
              </div>
            </div>

            <div class="mt-4 flex items-center gap-3">
              <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-semibold text-primary">
                {{ getCustomerInitials(booking.userFullName) }}
              </div>

              <div class="min-w-0 space-y-0.5">
                <NuxtLink
                  v-if="booking.userId"
                  :to="`/admin/users/${booking.userId}`"
                  class="block truncate text-base font-semibold text-primary hover:underline"
                >
                  {{ booking.userFullName }}
                </NuxtLink>
                <p
                  v-else
                  class="truncate text-base font-semibold text-highlighted"
                >
                  {{ booking.userFullName }}
                </p>
                <p class="truncate text-sm text-muted">
                  {{ booking.phone }}
                </p>
                <p class="truncate text-xs text-muted">
                  Создана: {{ formatDate(booking.createdAt) }}
                </p>
              </div>
            </div>

            <div class="mt-2 grid gap-3 border-t border-default pt-4 sm:grid-cols-2">
              <div class="space-y-1">
                <p class="text-[11px] uppercase tracking-wide text-muted">
                  Период
                </p>
                <p class="text-sm font-medium text-highlighted">
                  {{ formatShortDateTime(booking.startDate) }} -> {{ formatShortDateTime(booking.endDate) }}
                </p>
              </div>

              <div class="space-y-1">
                <p class="text-[11px] uppercase tracking-wide text-muted">
                  Тип
                </p>
                <p class="line-clamp-2 text-sm font-medium text-highlighted">
                  {{ getBookingTypeLabel(booking.type) }}
                </p>
              </div>
            </div>

            <div class="mt-2 space-y-1 border-t border-default pt-2">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                {{ booking.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
              </p>
              <p class="line-clamp-2 text-sm font-medium text-highlighted">
                {{ booking.type === 'Delivery' ? (booking.deliveryAddress || 'Адрес не указан') : booking.pickupPointLabel }}
              </p>
            </div>

            <div class="mt-2 space-y-1 border-t border-default pt-2">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Товары
              </p>
              <div
                v-if="booking.products.length"
                class="space-y-1.5"
              >
                <div
                  v-for="product in booking.products"
                  :key="`${booking.id}-${product.productId}`"
                >
                  <NuxtLink
                    :to="`/product/${product.productId}`"
                    class="block truncate rounded-2xl bg-elevated px-3 py-2 text-sm text-primary transition-colors hover:bg-primary/5"
                  >
                    {{ product.productShortName }}
                  </NuxtLink>
                </div>
              </div>
              <p
                v-else
                class="text-sm text-muted"
              >
                {{ booking.productShortName }}
              </p>
            </div>

            <div class="mt-2 flex items-end justify-between gap-3 border-t border-default pt-2">
              <div class="space-y-1">
                <p class="text-[11px] uppercase tracking-wide text-muted">
                  Итого
                </p>
                <div
                  v-if="booking.saleAmount > 0"
                  class="space-y-1"
                >
                  <p class="text-sm font-medium text-muted line-through">
                    {{ formatPrice(booking.totalCost) }} ₽
                  </p>
                  <p class="text-[18px] font-semibold text-highlighted">
                    {{ formatPrice(booking.saleTotalCost) }} ₽
                  </p>
                  <p class="text-xs text-muted">
                    Скидка {{ booking.saleAmount }}%
                  </p>
                </div>
                <p
                  v-else
                  class="text-[18px] font-semibold text-highlighted"
                >
                  {{ formatPrice(booking.totalCost) }} ₽
                </p>
              </div>

              <div class="text-right">
                <p class="text-xs text-muted">
                  Залог
                </p>
                <p class="text-sm font-medium text-highlighted">
                  {{ formatPrice(booking.deposit) }} ₽
                </p>
                <p class="mt-1 text-xs text-muted">
                  <span v-if="booking.closeDate">
                    Закрыта {{ formatShortDate(booking.closeDate) }}
                  </span>
                  <span v-else>
                    Активна до {{ formatShortDate(booking.endDate) }}
                  </span>
                </p>
              </div>
            </div>

            <div
              v-if="booking.extraServices.length"
              class="mt-2 space-y-1 border-t border-default pt-2"
            >
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Доп. услуги
              </p>
              <div class="space-y-1.5">
                <div
                  v-for="(service, serviceIndex) in booking.extraServices"
                  :key="`${booking.id}-card-service-${serviceIndex}`"
                  class="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
                >
                  <span class="truncate text-sm text-highlighted">
                    {{ service.name }}
                  </span>
                  <span class="shrink-0 text-sm font-medium text-highlighted">
                    {{ formatPrice(service.price) }} ₽
                  </span>
                </div>
              </div>
            </div>

            <div class="mt-4 flex flex-wrap gap-2 border-t border-default pt-4">
              <UButton
                color="neutral"
                variant="soft"
                size="xs"
                icon="i-lucide-file-text"
                class="rounded-full"
                :loading="generatingBookingId === booking.id"
                @click="generateContractPdf(booking)"
              >
                Договор
              </UButton>

              <UButton
                :to="`/admin/bookings/${booking.id}`"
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

        <div class="flex flex-col gap-3 rounded-3xl border border-default bg-default px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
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
    </div>

    <div
      class="pointer-events-none fixed left-[-20000px] top-0"
      aria-hidden="true"
    >
      <div ref="contractRootRef">
        <BookingContractDocument
          v-if="activeContractDocument"
          :document="activeContractDocument"
        />
      </div>
    </div>
  </section>
</template>
