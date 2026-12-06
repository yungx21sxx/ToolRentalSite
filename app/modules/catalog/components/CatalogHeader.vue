<script lang="ts" setup>
import type { CatalogMode, OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useRoute } from '#app'

import { useSiteStore } from '~/common/stores/site'
import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import YMapsModal from '~/common/ui/YMapsModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { useCatalogSelection } from '../composables/useCatalogSelection'
import { useCatalogStore } from '../stores/catalog'
import { buildCatalogPath, buildCatalogRouteQueryFromFilters, catalogModeFromPath } from '../utils/catalog-dto'
import { orderTypeOptions, sortOptions } from '../utils/catalog-options'
import CatalogActiveFilterChip from './CatalogActiveFilterChip.vue'

const route = useRoute()
const siteStore = useSiteStore()
const catalogStore = useCatalogStore()
const mode = computed(() => catalogModeFromPath(route.path))
const isSale = computed(() => mode.value === 'sale')
const { filters, pagination, rentalPointId } = storeToRefs(catalogStore)
const { rentalPointOptions } = storeToRefs(siteStore)
const { breadcrumbTrail, pageTitle } = useCatalogSelection()
const isDatePickerOpen = ref(false)
const isMapOpen = ref(false)

const selectedDates = computed({
  get() {
    return {
      startDate: filters.value.startDate ? new Date(filters.value.startDate) : null,
      endDate: filters.value.endDate ? new Date(filters.value.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    catalogStore.updateFilters({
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

const hasSelectedDates = computed(() => {
  return Boolean(filters.value.startDate || filters.value.endDate)
})

const selectedOrderTypeModel = computed<OrderType>({
  get: () => filters.value.orderType ?? 'self-pickup',
  set: (value) => {
    catalogStore.updateFilters({
      orderType: value
    })
  }
})

const isSelfPickup = computed(() => {
  return selectedOrderTypeModel.value === 'self-pickup'
})

const selectedOrderTypeLabel = computed(() => {
  return orderTypeOptions.find(option => option.value === selectedOrderTypeModel.value)?.label ?? 'Самовывоз'
})

const selectedRentalPointModel = computed({
  get: () => rentalPointId.value ?? undefined,
  set: (value: string | number | null) => {
    if (value === null) {
      catalogStore.updateRentalPoint(null)
      return
    }

    if (typeof value !== 'string') {
      return
    }

    catalogStore.updateRentalPoint(value)
  }
})

const hasSelectedRentalPoint = computed(() => {
  return isSelfPickup.value && Boolean(rentalPointId.value)
})

const selectedRentalPointLabel = computed(() => {
  if (!isSelfPickup.value || !rentalPointId.value) {
    return 'Не выбран'
  }

  return rentalPointOptions.value.find(option => option.value === rentalPointId.value)?.label ?? 'Не выбран'
})

const hasCustomSort = computed(() => {
  return filters.value.sortBy !== 'default'
})

const hasCustomOrderType = computed(() => {
  return selectedOrderTypeModel.value !== 'self-pickup'
})

const selectedSortLabel = computed(() => {
  return sortOptions.find(option => option.value === filters.value.sortBy)?.label ?? 'По умолчанию'
})

const hasActiveFilters = computed(() => {
  return hasCustomOrderType.value || hasSelectedDates.value || hasSelectedRentalPoint.value || hasCustomSort.value
})

const breadcrumbItems = computed(() => {
  const currentQuery = buildCatalogRouteQueryFromFilters(filters.value, 1, rentalPointId.value, mode.value)
  const [home, ...rest] = breadcrumbTrail.value

  if (!home) {
    return []
  }

  return [
    {
      label: home.label,
      to: home.path,
      icon: 'i-lucide-house'
    },
    ...rest.map(item => ({
      label: item.label,
      to: {
        path: item.path,
        query: currentQuery
      }
    }))
  ]
})

function catalogModeLink(next: CatalogMode) {
  return {
    path: buildCatalogPath(filters.value.category, filters.value.subcategory, next),
    query: next === 'sale'
      ? { sortBy: filters.value.sortBy !== 'default' ? filters.value.sortBy : undefined }
      : buildCatalogRouteQueryFromFilters(filters.value, 1, rentalPointId.value, 'rent')
  }
}

function resetAllFilters() {
  catalogStore.updateFilters({
    orderType: 'self-pickup',
    startDate: null,
    endDate: null,
    sortBy: 'default'
  })
  catalogStore.updateRentalPoint(null)
}
</script>

<template>
  <div class="relative overflow-hidden border-b border-default/80 bg-white">
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-linear-to-b from-primary/3 via-primary/0 to-transparent"
    />

    <UContainer class="relative space-y-6 py-6 sm:space-y-8 sm:py-8">
      <UBreadcrumb :items="breadcrumbItems" color="neutral" />

      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
            <span class="size-1.5 rounded-full bg-primary" />
            {{ isSale ? 'Каталог магазина' : 'Каталог инструмента' }}
          </div>

          <div class="space-y-2">
            <h1 class="max-w-2xl text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
              {{ pageTitle }}
            </h1>
            <p class="max-w-2xl text-sm leading-6 text-muted sm:text-base">
              {{ isSale
                ? 'Выберите категорию и перейдите к товарам, которые можно купить.'
                : 'Выберите, как забрать инструмент, и перейдите к подходящим товарам.' }}
            </p>
          </div>
        </div>

        <div
          class="inline-flex items-center gap-2 self-start rounded-full bg-white px-3 py-1.5 text-sm font-medium text-highlighted ring-1 ring-default"
        >
          <UIcon name="i-lucide-package-search" class="size-4 text-primary" />
          <span>Найдено: {{ pagination.total }}</span>
        </div>
      </div>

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
            @update:model-value="catalogStore.updateFilters({ sortBy: $event ?? 'default' })"
          />
        </label>

        <nav
          class="flex border-b border-slate-200"
          aria-label="Аренда или покупка"
        >
          <NuxtLink
            :to="catalogModeLink('rent')"
            class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
            :class="mode === 'rent' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
            :aria-current="mode === 'rent' ? 'page' : undefined"
          >
            Аренда
          </NuxtLink>
          <NuxtLink
            :to="catalogModeLink('sale')"
            class="-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors"
            :class="mode === 'sale' ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-950'"
            :aria-current="mode === 'sale' ? 'page' : undefined"
          >
            Покупка
          </NuxtLink>
        </nav>
      </div>

      <div v-if="!isSale" class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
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
              :variant="selectedOrderTypeModel === option.value ? 'solid' : 'outline'" size="lg"
              class="justify-center rounded-2xl" @click="selectedOrderTypeModel = option.value"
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
              color="neutral" variant="outline" size="lg" icon="i-lucide-calendar-days"
              class="min-w-0 flex-1 justify-start rounded-2xl" @click="isDatePickerOpen = true"
            >
              <span class="truncate">
                {{ formattedDates }}
              </span>
            </UButton>

            <UButton
              v-if="hasSelectedDates" color="neutral" variant="outline" size="lg" square icon="i-lucide-x"
              class="shrink-0 rounded-2xl" aria-label="Сбросить даты"
              @click="catalogStore.updateFilters({ startDate: null, endDate: null })"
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
            size="lg"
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
          @click="catalogStore.updateFilters({ orderType: 'self-pickup' })"
        />

        <CatalogActiveFilterChip
          v-if="hasSelectedDates" icon="i-lucide-calendar-days" :label="formattedDates"
          @click="catalogStore.updateFilters({ startDate: null, endDate: null })"
        />

        <CatalogActiveFilterChip
          v-if="hasSelectedRentalPoint" icon="i-lucide-map-pinned"
          :label="selectedRentalPointLabel" @click="catalogStore.updateRentalPoint(null)"
        />

        <CatalogActiveFilterChip
          v-if="hasCustomSort" icon="i-lucide-arrow-up-down" :label="selectedSortLabel"
          @click="catalogStore.updateFilters({ sortBy: 'default' })"
        />

        <UButton
          color="neutral" variant="ghost" size="sm" icon="i-lucide-rotate-ccw" class="rounded-full"
          @click="resetAllFilters"
        >
          Сбросить всё
        </UButton>
      </div>
    </UContainer>

    <DatePickerModal v-model:open="isDatePickerOpen" v-model:dates="selectedDates" />
    <YMapsModal v-model:open="isMapOpen" />
  </div>
</template>
