<script lang="ts" setup>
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

const categoriesStore = useCategoriesStore()
const rentalPointStore = useRentalPointStore()
const catalogStore = useCatalogStore()
const { filters, pagination, rentalPointId } = storeToRefs(catalogStore)
const { items: categories } = storeToRefs(categoriesStore)
const { rentalPointOptions } = storeToRefs(rentalPointStore)
const isDatePickerOpen = ref(false)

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
    label: 'По популярности',
    value: 'popularity-desc'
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
  return Boolean(rentalPointId.value)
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

await categoriesStore.load()
</script>

<template>
  <div class="border-b border-default bg-default shadow-sm">
    <UContainer class="flex flex-col gap-4 pt-8 pb-8">
      <div class="flex flex-col gap-3">
        <UBreadcrumb
          :items="breadcrumbItems"
          color="neutral"
        />

        <div class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between mb-2">
          <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl mt-3">
            {{ pageTitle }}
          </h1>

          <p class="text-sm text-muted">
            Найдено: {{ pagination.total }} товаров
          </p>
        </div>
      </div>

      <div class="grid gap-3 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_240px_260px]">
        <div class="rounded-2xl border border-default bg-neutral-50 p-3">
          <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Даты аренды
          </p>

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

        <div class="rounded-2xl border border-default bg-neutral-50 p-3">
          <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Пункт проката
          </p>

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

        <div class="rounded-2xl border border-default bg-neutral-50 p-3">
          <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Сортировка
          </p>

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
    </UContainer>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>
</template>
