<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { useCategoriesStore } from '~/common/stores/categories'
import { useRentalPointStore } from '~/common/stores/rental-point'
import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { useCatalogStore } from '../stores/catalog'
import {
  buildCatalogPath,
  buildCatalogRouteQueryFromFilters
} from '../utils/catalog-dto'

interface SortOptionItem {
  label: string
  value: NonNullable<ReturnType<typeof useCatalogStore>['filters']['sortBy']>
}

interface OrderTypeOptionItem {
  label: string
  value: OrderType
}

const categoriesStore = useCategoriesStore()
const rentalPointStore = useRentalPointStore()
const catalogStore = useCatalogStore()
const { filters, pagination, rentalPointId } = storeToRefs(catalogStore)
const { items: categories } = storeToRefs(categoriesStore)
const { rentalPointOptions } = storeToRefs(rentalPointStore)
const isDatePickerOpen = ref(false)

const orderTypeOptions: OrderTypeOptionItem[] = [
  {
    label: 'Самовывоз',
    value: 'self-pickup'
  },
  {
    label: 'Доставка',
    value: 'delivery'
  }
]

const sortOptions: SortOptionItem[] = [
  {
    label: 'По умолчанию',
    value: 'default'
  },
  {
    label: 'Сначала дешевле',
    value: 'price-asc'
  },
  {
    label: 'Сначала дороже',
    value: 'price-desc'
  },
  {
    label: 'По алфавиту А-Я',
    value: 'alphabet-asc'
  },
  {
    label: 'По алфавиту Я-А',
    value: 'alphabet-desc'
  }
]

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
  get: () => rentalPointId.value ?? rentalPointOptions.value[0]?.value,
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

const currentCategory = computed(() => {
  return categories.value.find(category => category.slug === filters.value.category) ?? null
})

const currentSubCategory = computed(() => {
  if (!currentCategory.value || !filters.value.subcategory) {
    return null
  }

  return currentCategory.value.subCategories.find(subCategory => subCategory.slug === filters.value.subcategory) ?? null
})

const pageTitle = computed(() => {
  return currentSubCategory.value?.name
    ?? currentCategory.value?.name
    ?? 'Каталог'
})

const breadcrumbItems = computed(() => {
  const currentQuery = buildCatalogRouteQueryFromFilters(filters.value, 1, rentalPointId.value)
  const items = [
    {
      label: 'Главная',
      to: '/',
      icon: 'i-lucide-house'
    },
    {
      label: 'Каталог',
      to: {
        path: '/catalog',
        query: currentQuery
      }
    }
  ]

  if (currentCategory.value) {
    items.push({
      label: currentCategory.value.name,
      to: {
        path: buildCatalogPath(currentCategory.value.slug),
        query: currentQuery
      }
    })
  }

  if (currentSubCategory.value && currentCategory.value) {
    items.push({
      label: currentSubCategory.value.name,
      to: {
        path: buildCatalogPath(currentCategory.value.slug, currentSubCategory.value.slug),
        query: currentQuery
      }
    })
  }

  return items
})

function resetAllFilters() {
  catalogStore.updateFilters({
    orderType: 'self-pickup',
    startDate: null,
    endDate: null,
    sortBy: 'default'
  })
  catalogStore.updateRentalPoint(null)
}

await categoriesStore.load()
</script>

<template>
  <div class="border-b border-default bg-default shadow-sm">
    <UContainer class="space-y-5 py-6 sm:py-8">
      <div class="space-y-4">
        <UBreadcrumb
          :items="breadcrumbItems"
          color="neutral"
        />

        <div class="mt-6 sm:mt-8">
          <div class="space-y-4">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div class="space-y-2">
                <div class="space-y-1">
                  <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
                    {{ pageTitle }}
                  </h1>

                  <p class="max-w-2xl text-sm text-muted">
                    Подберите подходящий инструмент по датам, пункту проката и удобной сортировке.
                  </p>
                </div>
              </div>

              <div class="inline-flex items-center gap-2 self-start rounded-full bg-default px-3 py-1.5 text-sm font-medium text-highlighted ring-1 ring-default">
                <UIcon
                  name="i-lucide-package-search"
                  class="size-4 text-primary"
                />
                <span>Найдено: {{ pagination.total }}</span>
              </div>
            </div>

            <div class="">
              <div class="grid gap-6 lg:gap-3 lg:grid-cols-2 xl:grid-cols-4">
                <div class="space-y-2 lg:rounded-2xl lg:bg-neutral-50 lg:p-3">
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
                      v-for="option in orderTypeOptions"
                      :key="option.value"
                      color="primary"
                      :variant="selectedOrderTypeModel === option.value ? 'solid' : 'outline'"
                      size="lg"
                      class="justify-center rounded-2xl"
                      @click="selectedOrderTypeModel = option.value"
                    >
                      {{ option.label }}
                    </UButton>
                  </div>
                </div>

                <div class="space-y-2 lg:rounded-2xl lg:bg-neutral-50 lg:p-3">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                      Даты аренды
                    </p>
                    <span
                      class="text-xs"
                      :class="hasSelectedDates ? 'text-primary' : 'text-muted'"
                    >
                      {{ hasSelectedDates ? 'Выбраны' : 'Не выбраны' }}
                    </span>
                  </div>

                  <div class="flex gap-2">
                    <UButton
                      color="neutral"
                      variant="outline"
                      size="lg"
                      icon="i-lucide-calendar-days"
                      class="min-w-0 flex-1 justify-start rounded-2xl"
                      @click="isDatePickerOpen = true"
                    >
                      <span class="truncate">
                        {{ formattedDates }}
                      </span>
                    </UButton>

                    <UButton
                      v-if="hasSelectedDates"
                      color="neutral"
                      variant="outline"
                      size="lg"
                      square
                      icon="i-lucide-x"
                      class="shrink-0 rounded-2xl"
                      aria-label="Сбросить даты"
                      @click="catalogStore.updateFilters({ startDate: null, endDate: null })"
                    />
                  </div>
                </div>

                <div
                  v-if="isSelfPickup"
                  class="space-y-2 lg:rounded-2xl lg:bg-neutral-50 lg:p-3"
                >
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                      Пункт проката
                    </p>
                    <span
                      class="truncate text-xs"
                      :class="hasSelectedRentalPoint ? 'text-primary' : 'text-muted'"
                    >
                      {{ hasSelectedRentalPoint ? 'Выбран' : 'Не выбран' }}
                    </span>
                  </div>

                  <div class="flex gap-2">
                    <USelect
                      v-model="selectedRentalPointModel"
                      :items="rentalPointOptions"
                      value-key="value"
                      label-key="label"
                      placeholder="Выберите пункт"
                      size="lg"
                      class="min-w-0 flex-1"
                    />

                    <UButton
                      v-if="hasSelectedRentalPoint"
                      color="neutral"
                      variant="outline"
                      size="lg"
                      square
                      icon="i-lucide-x"
                      class="shrink-0 rounded-2xl"
                      aria-label="Сбросить пункт проката"
                      @click="catalogStore.updateRentalPoint(null)"
                    />
                  </div>
                </div>

                <div class="space-y-2 lg:rounded-2xl lg:bg-neutral-50 lg:p-3">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-[11px] font-medium uppercase tracking-wide text-muted">
                      Сортировка
                    </p>
                    <span
                      class="truncate text-xs"
                      :class="hasCustomSort ? 'text-primary' : 'text-muted'"
                    >
                      {{ hasCustomSort ? 'Активна' : 'По умолчанию' }}
                    </span>
                  </div>

                  <USelect
                    :model-value="filters.sortBy"
                    :items="sortOptions"
                    value-key="value"
                    label-key="label"
                    size="lg"
                    class="w-full"
                    @update:model-value="catalogStore.updateFilters({ sortBy: $event ?? 'default' })"
                  />
                </div>
              </div>

              <div
                v-if="hasActiveFilters"
                class="mt-3 flex flex-wrap items-center gap-2 border-t border-default pt-3"
              >
                <button
                  v-if="hasCustomOrderType"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm text-primary transition hover:bg-primary/10"
                  @click="catalogStore.updateFilters({ orderType: 'self-pickup' })"
                >
                  <UIcon
                    name="i-lucide-truck"
                    class="size-4"
                  />
                  <span class="max-w-[220px] truncate">{{ selectedOrderTypeLabel }}</span>
                  <UIcon
                    name="i-lucide-x"
                    class="size-4"
                  />
                </button>

                <button
                  v-if="hasSelectedDates"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm text-primary transition hover:bg-primary/10"
                  @click="catalogStore.updateFilters({ startDate: null, endDate: null })"
                >
                  <UIcon
                    name="i-lucide-calendar-days"
                    class="size-4"
                  />
                  <span class="max-w-[220px] truncate">{{ formattedDates }}</span>
                  <UIcon
                    name="i-lucide-x"
                    class="size-4"
                  />
                </button>

                <button
                  v-if="hasSelectedRentalPoint"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm text-primary transition hover:bg-primary/10"
                  @click="catalogStore.updateRentalPoint(null)"
                >
                  <UIcon
                    name="i-lucide-map-pinned"
                    class="size-4"
                  />
                  <span class="max-w-[220px] truncate">{{ selectedRentalPointLabel }}</span>
                  <UIcon
                    name="i-lucide-x"
                    class="size-4"
                  />
                </button>

                <button
                  v-if="hasCustomSort"
                  type="button"
                  class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm text-primary transition hover:bg-primary/10"
                  @click="catalogStore.updateFilters({ sortBy: 'default' })"
                >
                  <UIcon
                    name="i-lucide-arrow-up-down"
                    class="size-4"
                  />
                  <span class="max-w-[220px] truncate">{{ selectedSortLabel }}</span>
                  <UIcon
                    name="i-lucide-x"
                    class="size-4"
                  />
                </button>

                <UButton
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  icon="i-lucide-rotate-ccw"
                  class="rounded-full"
                  @click="resetAllFilters"
                >
                  Сбросить всё
                </UButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UContainer>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>
</template>
