<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { fetchAdminBookingsTable } from '../api/bookings.api'
import { useBookingContractPdf } from '../composables/useBookingContractPdf'
import { bookingSortingOptions } from '../constants/booking-sorting'
import {
  ADMIN_BOOKINGS_TABLE_KEY,
  bookingStatusOptions,
  pageSizeOptions
} from '../constants/booking-table'
import { bookingTypeOptions } from '../constants/booking-type-options'
import { bookingViewItems } from '../constants/booking-view'
import { useAdminBookingsTableStore } from '../stores/bookings-table'
import AdminBookingsCards from './AdminBookingsCards.vue'
import AdminBookingsDataTable from './AdminBookingsDataTable.vue'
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

const listSortingModel = computed({
  get() {
    const currentSorting = JSON.stringify(sortingModel.value)

    return bookingSortingOptions.find(option => JSON.stringify(option.sorting) === currentSorting)?.value
      ?? bookingSortingOptions[0]?.value
      ?? undefined
  },
  set(value: string | number | null) {
    if (typeof value !== 'string') {
      return
    }

    const selectedOption = bookingSortingOptions.find(option => option.value === value)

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
          :items="bookingViewItems"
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
            :items="bookingSortingOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>
      </div>

      <AdminBookingsDataTable
        v-if="viewMode === 'table'"
        v-model:sorting="sortingModel"
        :rows="rows"
        :pending="pending"
        :page="page"
        :meta="meta"
        :generating-booking-id="generatingBookingId"
        @update:page="bookingsTableStore.setPage"
        @generate-contract="generateContractPdf"
      />

      <AdminBookingsCards
        v-else
        :rows="rows"
        :page="page"
        :meta="meta"
        :generating-booking-id="generatingBookingId"
        @update:page="bookingsTableStore.setPage"
        @generate-contract="generateContractPdf"
      />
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
