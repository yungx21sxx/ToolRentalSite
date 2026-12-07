<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { fetchAdminBookingsTable } from '../api/bookings.api'
import { useBookingContractPdf } from '../composables/useBookingContractPdf'
import { bookingSortingOptions } from '../constants/booking-sorting'
import {
  ADMIN_BOOKINGS_TABLE_KEY,
  bookingStatusOptions,
  clientSearchTypeOptions,
  pageSizeOptions,
  productSearchTypeOptions
} from '../constants/booking-table'
import { bookingTypeOptions } from '../constants/booking-type-options'
import { bookingViewItems } from '../constants/booking-view'
import { useAdminBookingsTableStore } from '../stores/bookings-table'
import AdminBookingsCards from './AdminBookingsCards.vue'
import AdminBookingsDataTable from './AdminBookingsDataTable.vue'
import BookingContractDocument from './BookingContractDocument.vue'

const bookingsTableStore = useAdminBookingsTableStore()
const isDatePickerOpen = ref(false)

const {
  page,
  startDate,
  endDate,
  isFiltersOpen,
  productSearchType,
  rawProductSearchQuery,
  clientSearchType,
  rawClientSearchQuery,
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

function parseInputDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return new Date(value)
  }

  const [, year, month, day] = match

  return new Date(Number(year), Number(month) - 1, Number(day))
}

function formatDateForInput(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const selectedDates = computed({
  get() {
    return {
      startDate: startDate.value ? parseInputDate(startDate.value) : null,
      endDate: endDate.value ? parseInputDate(endDate.value) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    bookingsTableStore.setStartDate(value.startDate ? formatDateForInput(value.startDate) : null)
    bookingsTableStore.setEndDate(value.endDate ? formatDateForInput(value.endDate) : null)
  }
})
const formattedSelectedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate,
    emptyLabel: 'Выбрать период',
    month: 'long'
  })
})
const productSearchPlaceholder = computed(() => {
  return productSearchType.value === 'sku' ? 'Введите артикул' : 'Введите название'
})
const clientSearchPlaceholder = computed(() => {
  return clientSearchType.value === 'phone' ? 'Введите телефон' : 'Введите ФИО'
})

function onProductSearchInput(value: string | number) {
  bookingsTableStore.applyProductSearchQuery(String(value ?? ''))
}

function onProductSearchTypeChange(value: string | number) {
  bookingsTableStore.setProductSearchType(value === 'sku' ? 'sku' : 'name')
}

function onClientSearchInput(value: string | number) {
  bookingsTableStore.applyClientSearchQuery(String(value ?? ''))
}

function onClientSearchTypeChange(value: string | number) {
  bookingsTableStore.setClientSearchType(value === 'phone' ? 'phone' : 'full-name')
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Брони
        </h2>
        <p class="mt-1 text-sm text-muted">
          Найдено: <span class="font-medium text-highlighted">{{ meta.total }}</span>
        </p>
      </div>

      <UButton
        to="/admin/bookings/create"
        icon="i-lucide-plus"
        class="shrink-0 rounded-xl"
        aria-label="Создать бронь"
      >
        <span class="hidden sm:inline">Создать бронь</span>
      </UButton>
    </div>

    <div class="flex flex-col gap-3">
      <p class="text-sm text-muted">
        Поиск можно вести <span class="font-medium text-highlighted">по товару</span>
        или <span class="font-medium text-highlighted">по клиенту</span> — поля независимы.
      </p>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-end">
        <UButton
          color="neutral"
          variant="outline"
          size="md"
          class="w-full justify-between rounded-xl sm:w-72 sm:shrink-0"
          @click="isDatePickerOpen = true"
        >
          <span class="truncate">{{ formattedSelectedDates }}</span>
          <UIcon name="i-lucide-calendar-range" class="size-4 shrink-0" />
        </UButton>

        <UFormField
          label="Товар"
          class="min-w-0 flex-1"
        >
          <div class="flex min-w-0 max-md:flex-col max-md:items-start items-center gap-2">
            <USelect
              :model-value="productSearchType"
              :items="productSearchTypeOptions"
              value-key="value"
              label-key="label"
              size="md"
              class="w-36 shrink-0 max-md:w-full"
              aria-label="Тип поиска товара"
              @update:model-value="onProductSearchTypeChange"
            />
            <UInput
              :model-value="rawProductSearchQuery"
              :placeholder="productSearchPlaceholder"
              icon="i-lucide-package-search"
              size="md"
              class="min-w-0 flex-1"
              @update:model-value="onProductSearchInput"
            />
          </div>
        </UFormField>

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-refresh-cw"
          size="md"
          class="shrink-0 rounded-xl"
          aria-label="Обновить"
          :loading="pending"
          @click="refresh()"
        />

        <UButton
          icon="i-lucide-sliders-horizontal"
          size="md"
          class="w-full justify-center rounded-xl sm:w-auto sm:shrink-0"
          @click="isFiltersOpen = true"
        >
          Фильтры
        </UButton>
      </div>

      <UFormField label="Клиент">
        <div class="flex min-w-0 max-md:flex-col max-md:items-start items-center gap-2">
          <USelect
            :model-value="clientSearchType"
            :items="clientSearchTypeOptions"
            value-key="value"
            label-key="label"
            size="md"
            class="w-36 shrink-0 max-md:w-full"
            aria-label="Тип поиска клиента"
            @update:model-value="onClientSearchTypeChange"
          />
          <UInput
            :model-value="rawClientSearchQuery"
            :placeholder="clientSearchPlaceholder"
            icon="i-lucide-user-round-search"
            size="md"
            class="min-w-0 flex-1 max-md:w-full"
            @update:model-value="onClientSearchInput"
          />
        </div>
      </UFormField>
    </div>

    <div
      v-if="error"
      class="rounded-2xl border border-error/30 bg-error/5 p-5"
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
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
      without-min-date
    />

    <USlideover
      v-model:open="isFiltersOpen"
      side="right"
      title="Фильтры"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="space-y-6">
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

          <div class="flex gap-2">
            <UButton
              class="flex-1 justify-center"
              @click="isFiltersOpen = false"
            >
              Применить
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              class="flex-1 justify-center"
              :disabled="!hasActiveFilters"
              @click="bookingsTableStore.resetFilters"
            >
              Сбросить
            </UButton>
          </div>
        </div>
      </template>
    </USlideover>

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
