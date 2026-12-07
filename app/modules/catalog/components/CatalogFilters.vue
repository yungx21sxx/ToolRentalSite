<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router'
import type { CatalogMode, OrderType, SortByOption } from '#shared/types/client/dto/catalog-fetch.dto'
import type { RentalPointOption } from '#shared/types/client/response/categories-init.response'
import type { CatalogFilters } from '~/modules/catalog/types/catalog-filters'

import { computed, ref } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import YMapsModal from '~/common/ui/YMapsModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { orderTypeOptions, sortOptions } from '../utils/catalog-options'
import CatalogActiveFilterChip from './CatalogActiveFilterChip.vue'

const props = defineProps<{
  mode: CatalogMode
  filters: CatalogFilters
  rentalPointId: string | null
  rentalPointOptions: RentalPointOption[]
  rentTo: RouteLocationRaw
  saleTo: RouteLocationRaw
}>()

const emit = defineEmits<{
  updateFilters: [filters: Partial<CatalogFilters>]
  updateRentalPoint: [rentalPointId: string | null]
  resetFilters: []
}>()

const isDatePickerOpen = ref(false)
const isMapOpen = ref(false)
const isSale = computed(() => props.mode === 'sale')

const selectedDates = computed({
  get() {
    return {
      startDate: props.filters.startDate ? new Date(props.filters.startDate) : null,
      endDate: props.filters.endDate ? new Date(props.filters.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    emit('updateFilters', {
      startDate: value.startDate ? value.startDate.toISOString() : null,
      endDate: value.endDate ? value.endDate.toISOString() : null
    })
  }
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate
  })
})

const hasSelectedDates = computed(() => Boolean(props.filters.startDate || props.filters.endDate))
const selectedOrderType = computed(() => props.filters.orderType ?? 'self-pickup')
const isSelfPickup = computed(() => selectedOrderType.value === 'self-pickup')
const selectedOrderTypeLabel = computed(() => {
  return orderTypeOptions.find(option => option.value === selectedOrderType.value)?.label ?? 'Самовывоз'
})
const hasSelectedRentalPoint = computed(() => isSelfPickup.value && Boolean(props.rentalPointId))
const selectedRentalPointLabel = computed(() => {
  if (!isSelfPickup.value || !props.rentalPointId) {
    return 'Не выбран'
  }

  return props.rentalPointOptions.find(option => option.value === props.rentalPointId)?.label ?? 'Не выбран'
})
const hasCustomSort = computed(() => props.filters.sortBy !== 'default')
const hasCustomOrderType = computed(() => selectedOrderType.value !== 'self-pickup')
const selectedSortLabel = computed(() => {
  return sortOptions.find(option => option.value === props.filters.sortBy)?.label ?? 'По умолчанию'
})
const hasActiveFilters = computed(() => {
  return hasCustomOrderType.value || hasSelectedDates.value || hasSelectedRentalPoint.value || hasCustomSort.value
})

const selectedRentalPointModel = computed({
  get() {
    return props.rentalPointId ?? undefined
  },
  set(value: string | number | null) {
    if (value === null) {
      emit('updateRentalPoint', null)
      return
    }

    if (typeof value !== 'string') {
      return
    }

    emit('updateRentalPoint', value)
  }
})

function onSortChange(value: SortByOption | null) {
  emit('updateFilters', {
    sortBy: value ?? 'default'
  })
}

function onOrderTypeChange(value: OrderType) {
  emit('updateFilters', {
    orderType: value
  })
}
</script>

<template>
  <div>
    <div class="space-y-6 sm:space-y-8">
      <div class="flex flex-wrap items-end gap-x-8 gap-y-3">
        <label class="flex w-full min-w-0 flex-col gap-1.5 sm:w-56">
          <span class="text-xs font-medium text-muted">
            Сортировка
          </span>
          <USelect
            :model-value="filters.sortBy"
            :items="sortOptions"
            value-key="value"
            label-key="label"
            size="md"
            class="w-full"
            :ui="{ base: 'bg-white' }"
            @update:model-value="onSortChange"
          />
        </label>

        <nav
          class="flex border-b border-slate-200"
          aria-label="Аренда или покупка"
        >
          <NuxtLink
            :to="rentTo"
            class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
            :class="mode === 'rent' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
            :aria-current="mode === 'rent' ? 'page' : undefined"
          >
            Аренда
          </NuxtLink>
          <NuxtLink
            :to="saleTo"
            class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
            :class="mode === 'sale' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
            :aria-current="mode === 'sale' ? 'page' : undefined"
          >
            Покупка
          </NuxtLink>
        </nav>
      </div>

      <div v-if="!isSale" class="grid gap-4 lg:gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <div class="space-y-2 ">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Тип заказа
            </p>
            <span class="truncate text-xs text-primary">
              {{ selectedOrderTypeLabel }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <UButton
              v-for="option in orderTypeOptions" :key="option.value" color="primary"
              :variant="selectedOrderType === option.value ? 'solid' : 'outline'"
              class="justify-center rounded-2xl" @click="onOrderTypeChange(option.value)"
            >
              {{ option.label }}
            </UButton>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Даты аренды
            </p>
            <span class="text-xs" :class="hasSelectedDates ? 'text-primary' : 'text-muted'">
              {{ hasSelectedDates ? 'Выбраны' : 'Не выбраны' }}
            </span>
          </div>

          <div class="flex gap-2">
            <UButton
              color="neutral" variant="outline" icon="i-lucide-calendar-days"
              class="min-w-0 flex-1 justify-start rounded-2xl" @click="isDatePickerOpen = true"
            >
              <span class="truncate">
                {{ formattedDates }}
              </span>
            </UButton>

            <UButton
              v-if="hasSelectedDates" color="neutral" variant="outline" square icon="i-lucide-x"
              class="shrink-0 rounded-2xl" aria-label="Сбросить даты"
              @click="emit('updateFilters', { startDate: null, endDate: null })"
            />
          </div>
        </div>

        <div v-if="isSelfPickup" class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
              Пункт проката
            </p>
            <span class="truncate text-xs" :class="hasSelectedRentalPoint ? 'text-primary' : 'text-muted'">
              {{ hasSelectedRentalPoint ? 'Выбран' : 'Не выбран' }}
            </span>
          </div>

          <USelect
            v-model="selectedRentalPointModel"
            :items="rentalPointOptions"
            value-key="value"
            label-key="label"
            placeholder="Выберите пункт"
            size="md"
            class="min-w-0 w-full"
          />
          <UButton
            type="button"
            color="neutral"
            variant="link"
            size="sm"
            icon="i-lucide-map-pin"
            class="px-0"
            @click="isMapOpen = true"
          >
            Посмотреть на карте
          </UButton>
        </div>
      </div>

      <div v-if="hasActiveFilters" class="flex flex-wrap items-center gap-2">
        <CatalogActiveFilterChip
          v-if="hasCustomOrderType" icon="i-lucide-truck" :label="selectedOrderTypeLabel"
          @click="emit('updateFilters', { orderType: 'self-pickup' })"
        />

        <CatalogActiveFilterChip
          v-if="hasSelectedDates" icon="i-lucide-calendar-days" :label="formattedDates"
          @click="emit('updateFilters', { startDate: null, endDate: null })"
        />

        <CatalogActiveFilterChip
          v-if="hasSelectedRentalPoint" icon="i-lucide-map-pinned"
          :label="selectedRentalPointLabel" @click="emit('updateRentalPoint', null)"
        />

        <CatalogActiveFilterChip
          v-if="hasCustomSort" icon="i-lucide-arrow-up-down" :label="selectedSortLabel"
          @click="emit('updateFilters', { sortBy: 'default' })"
        />

        <UButton
          color="neutral" variant="ghost" size="sm" icon="i-lucide-rotate-ccw" class="rounded-full"
          @click="emit('resetFilters')"
        >
          Сбросить всё
        </UButton>
      </div>
    </div>

    <DatePickerModal v-model:open="isDatePickerOpen" v-model:dates="selectedDates" />
    <YMapsModal v-model:open="isMapOpen" />
  </div>
</template>
