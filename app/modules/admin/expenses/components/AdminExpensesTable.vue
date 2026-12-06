<script lang="ts" setup>
import type { ProgressGroupItem } from '@nuxt/ui'

import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useDevice } from '#imports'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { buildGroupedChartLabel, groupSequentialItemsByLimit } from '~/common/utils/chart-groups'
import { formatDateRange, formatNumericDate } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { deleteAdminExpenseRequest, fetchAdminExpenses } from '../api/expenses.api'
import {
  ADMIN_EXPENSES_TABLE_KEY,
  adminExpensesTableColumns
} from '../constants/expense-table'
import { useAdminExpensesTableStore } from '../stores/expenses-table'

const props = defineProps<{
  refreshVersion?: number
}>()

const { isMobile } = useDevice()
const expensesTableStore = useAdminExpensesTableStore()
const isDatePickerOpen = ref(false)
const isDeleteModalOpen = ref(false)
const expenseToDelete = ref<{ id: string, title: string } | null>(null)

const {
  requestBody,
  categoryModel,
  categoryOptions,
  startDate,
  endDate,
  hasActiveFilters
} = storeToRefs(expensesTableStore)

const refreshVersionKey = computed(() => props.refreshVersion ?? 0)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_EXPENSES_TABLE_KEY,
  () => fetchAdminExpenses(requestBody.value),
  {
    watch: [requestBody, refreshVersionKey]
  }
)

const columns = computed(() => [...adminExpensesTableColumns])
const rows = computed(() => data.value?.items ?? [])
const hasSelectedDates = computed(() => Boolean(startDate.value || endDate.value))
const maxChartPoints = computed(() => isMobile ? 10 : 20)
const summary = computed(() => {
  return data.value?.summary ?? {
    totalAmount: 0,
    totalItems: 0
  }
})
const chartCategories = {
  expenses: {
    name: 'Расходы',
    color: '#ef4444'
  }
}
const summaryPalette = [
  {
    color: 'error',
    icon: 'i-lucide-credit-card'
  },
  {
    color: 'warning',
    icon: 'i-lucide-receipt'
  },
  {
    color: 'success',
    icon: 'i-lucide-briefcase-business'
  },
  {
    color: 'primary',
    icon: 'i-lucide-store'
  },
  {
    color: 'secondary',
    icon: 'i-lucide-package'
  },
  {
    color: 'neutral',
    icon: 'i-lucide-folder'
  }
] as const
const groupedSummaryItems = computed(() => {
  const categoryMap = new Map<string, {
    label: string
    value: number
  }>()

  rows.value.forEach((item) => {
    const current = categoryMap.get(item.categoryId) ?? {
      label: item.categoryName,
      value: 0
    }

    current.value += item.amount
    categoryMap.set(item.categoryId, current)
  })

  return Array.from(categoryMap.values())
    .sort((left, right) => right.value - left.value || left.label.localeCompare(right.label, 'ru'))
})
const items = computed<ProgressGroupItem[]>(() => {
  return groupedSummaryItems.value.map((item, index) => {
    const paletteItem = summaryPalette[index % summaryPalette.length] ?? summaryPalette[0]

    return {
      label: item.label,
      value: item.value,
      color: paletteItem.color,
      icon: paletteItem.icon
    }
  })
})
const summaryLegendItems = computed(() => {
  return groupedSummaryItems.value.map((item, index) => ({
    ...item,
    color: items.value[index]?.color ?? summaryPalette[0].color,
    icon: items.value[index]?.icon ?? summaryPalette[0].icon
  }))
})

function parseInputDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return new Date(value)
  }

  const [, year, month, day] = match

  return new Date(Number(year), Number(month) - 1, Number(day))
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

function createMonthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function createExpenseDailyRange(startDate: Date, endDateExclusive: Date) {
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short'
  })
  const items: Array<{ key: string, label: string, start: Date, end: Date }> = []
  let cursor = new Date(startDate)

  while (cursor < endDateExclusive) {
    const next = addDays(cursor, 1)

    items.push({
      key: cursor.toISOString(),
      label: formatter.format(cursor).replace('.', ''),
      start: new Date(cursor),
      end: next
    })

    cursor = next
  }

  return items
}

function createExpenseMonthlyRange(startDate: Date, endDateExclusive: Date) {
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    year: '2-digit'
  })
  const items: Array<{ key: string, label: string, start: Date, end: Date }> = []
  let cursor = createMonthStart(startDate)

  while (cursor < endDateExclusive) {
    const next = addMonths(cursor, 1)

    items.push({
      key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      label: formatter.format(cursor).replace('.', ''),
      start: new Date(cursor),
      end: next
    })

    cursor = next
  }

  return items
}

const selectedDates = computed({
  get() {
    return {
      startDate: startDate.value ? parseInputDate(startDate.value) : null,
      endDate: endDate.value ? parseInputDate(endDate.value) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    expensesTableStore.setDateRange(
      value.startDate ? formatDateForInput(value.startDate) : null,
      value.endDate ? formatDateForInput(value.endDate) : null
    )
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
const expenseChartData = computed(() => {
  if (!rows.value.length) {
    return []
  }

  const expenseDates = rows.value
    .map(item => new Date(item.expenseDate))
    .filter(date => !Number.isNaN(date.getTime()))
    .sort((left, right) => left.getTime() - right.getTime())

  const rangeStart = selectedDates.value.startDate ?? expenseDates[0]
  const rangeEnd = selectedDates.value.endDate ?? expenseDates[expenseDates.length - 1]

  if (!rangeStart || !rangeEnd) {
    return []
  }

  const rangeEndExclusive = addDays(rangeEnd, 1)
  const rangeDurationInDays = Math.max(
    1,
    Math.ceil((rangeEndExclusive.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24))
  )
  const chartRange = hasSelectedDates.value || rangeDurationInDays <= 45
    ? createExpenseDailyRange(rangeStart, rangeEndExclusive)
    : createExpenseMonthlyRange(rangeStart, rangeEndExclusive)
  const groupedChartRange = groupSequentialItemsByLimit(chartRange, maxChartPoints.value)

  return groupedChartRange.map((periods) => {
    const firstPeriod = periods[0]!
    const lastPeriod = periods[periods.length - 1]!
    const expenses = rows.value.filter((item) => {
      const expenseDate = new Date(item.expenseDate)

      return expenseDate >= firstPeriod.start && expenseDate < lastPeriod.end
    })

    return {
      label: buildGroupedChartLabel(firstPeriod.label, lastPeriod.label),
      expenses: expenses.reduce((total, item) => total + item.amount, 0)
    }
  })
})
const expenseChartTitle = computed(() => {
  return hasSelectedDates.value ? 'Расходы в выбранном диапазоне' : 'Расходы по периодам'
})
const expenseChartDescription = computed(() => {
  return hasSelectedDates.value
    ? `Динамика расходов внутри периода ${formattedSelectedDates.value}. По оси X отображается до ${maxChartPoints.value} сгруппированных интервалов.`
    : `Динамика всех расходов из текущей выборки. По оси X отображается до ${maxChartPoints.value} сгруппированных интервалов.`
})
const expenseChartTicks = computed(() => {
  return expenseChartData.value.map((_, index) => index)
})

watch(
  () => data.value?.filters.categories,
  (categories) => {
    expensesTableStore.updateCategories(categories ?? [])
  },
  {
    immediate: true
  }
)

function formatDateForInput(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(value: string) {
  return formatNumericDate(value)
}

function clearDateRange() {
  expensesTableStore.setDateRange(null, null)
}

function askDeleteExpense(expense: { id: string, title: string }) {
  expenseToDelete.value = expense
  isDeleteModalOpen.value = true
}

const deleteExpenseOperation = computed(() => ({
  title: 'Удалить расход?',
  subtitle: expenseToDelete.value
    ? `«${expenseToDelete.value.title}» будет удалён без возможности восстановления.`
    : 'Расход будет удалён без возможности восстановления.',
  confirmText: 'Удалить',
  cancelText: 'Отмена',
  async onConfirm() {
    if (!expenseToDelete.value) {
      return
    }

    await deleteAdminExpenseRequest(expenseToDelete.value.id)
    expenseToDelete.value = null
    await refresh()
  }
}))

function formatExpenseYAxisTick(value: number) {
  if (typeof value !== 'number') {
    return ''
  }

  return `${formatPrice(value)} ₽`
}

function formatExpenseXAxisTick(value: number | Date) {
  if (!expenseChartData.value.length) {
    return ''
  }

  const resolvedIndex = Math.max(
    0,
    Math.min(
      expenseChartData.value.length - 1,
      Math.round(typeof value === 'number' ? value : 0)
    )
  )

  return expenseChartData.value[resolvedIndex]?.label ?? ''
}
</script>

<template>
  <section class="space-y-6">
    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
      <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-4 md:grid-cols-2">
          <UFormField label="Группа расходов">
            <USelect
              v-model="categoryModel" :items="categoryOptions" value-key="value" label-key="label"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Диапазон дат">
            <UButton
              color="neutral" variant="outline" class="w-full justify-between rounded-xl"
              @click="isDatePickerOpen = true"
            >
              <span class="truncate">{{ formattedSelectedDates }}</span>
              <UIcon name="i-lucide-calendar-range" class="size-4 shrink-0" />
            </UButton>
          </UFormField>
        </div>

        <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-muted">
            Найдено записей: <span class="font-medium text-highlighted">{{ summary.totalItems }}</span>
          </p>

          <div class="flex flex-wrap gap-2">
            <UButton color="neutral" variant="outline" :disabled="pending" @click="refresh()">
              Обновить
            </UButton>

            <UButton color="neutral" variant="ghost" :disabled="!startDate && !endDate" @click="clearDateRange">
              Сбросить даты
            </UButton>

            <UButton
              color="neutral" variant="ghost" :disabled="!hasActiveFilters"
              @click="expensesTableStore.resetFilters"
            >
              Сбросить всё
            </UButton>
          </div>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <p class="text-sm text-muted">
            Сумма расходов
          </p>
          <p class="mt-2 text-3xl font-semibold text-highlighted">
            {{ formatPrice(summary.totalAmount) }} ₽
          </p>
          <p class="mt-2 text-sm text-muted">
            По текущему фильтру таблицы
          </p>
        </div>

        <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <p class="text-sm text-muted">
            Период
          </p>
          <p class="mt-2 text-lg font-semibold text-highlighted">
            {{ formattedSelectedDates }}
          </p>
          <p class="mt-2 text-sm text-muted">
            Фильтр применяется к дате расхода
          </p>
        </div>
      </div>
    </div>

    <div v-if="error" class="rounded-2xl border border-error/30 bg-error/5 p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Не удалось загрузить расходы
          </h3>
          <p class="text-sm text-muted">
            Попробуйте обновить список ещё раз.
          </p>
        </div>

        <UButton color="neutral" variant="outline" @click="refresh()">
          Повторить
        </UButton>
      </div>
    </div>

    <div v-else class="space-y-4">
      <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="mb-5 space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            {{ expenseChartTitle }}
          </h3>
          <p class="text-sm text-muted">
            {{ expenseChartDescription }}
          </p>
        </div>

        <div v-if="expenseChartData.length" class="rounded-2xl border border-default/80 bg-neutral-50/60 p-3 sm:p-4">
          <ClientOnly>
            <LineChart
              :data="expenseChartData" :categories="chartCategories" :height="isMobile ? 280 : 360"
              :x-explicit-ticks="expenseChartTicks" :y-num-ticks="6" :x-formatter="formatExpenseXAxisTick"
              :y-formatter="formatExpenseYAxisTick" :line-width="3" :hide-legend="true" :x-grid-line="false"
              :y-grid-line="true"
            />

            <template #fallback>
              <USkeleton class="h-[280px] w-full rounded-2xl sm:h-[360px]" />
            </template>
          </ClientOnly>
        </div>

        <div v-else class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted">
          Пока нет данных для графика расходов.
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Сводка по расходам
          </h3>
          <p class="text-sm text-muted">
            Распределение суммы по всем группам расходов в текущем фильтре.
          </p>
        </div>

        <div v-if="items.length" class="mt-5 space-y-5">
          <UProgressGroup :max="Math.max(summary.totalAmount, 1)" :items="items" class="w-full" />

          <div class="grid gap-3 lg:grid-cols-2">
            <div
              v-for="item in summaryLegendItems" :key="item.label"
              class="flex items-center justify-between gap-3 rounded-2xl border border-default/80 bg-neutral-50/50 px-4 py-3"
            >
              <div class="flex min-w-0 items-center gap-3">
                <span
                  class="flex size-9 shrink-0 items-center justify-center rounded-xl" :class="{
                    'bg-error/10 text-error': item.color === 'error',
                    'bg-warning/10 text-warning': item.color === 'warning',
                    'bg-success/10 text-success': item.color === 'success',
                    'bg-primary/10 text-primary': item.color === 'primary',
                    'bg-secondary/10 text-secondary': item.color === 'secondary',
                    'bg-neutral-100 text-muted': item.color === 'neutral'
                  }"
                >
                  <UIcon :name="item.icon" class="size-4" />
                </span>

                <div class="min-w-0">
                  <p class="truncate font-medium text-highlighted">
                    {{ item.label }}
                  </p>
                  <p class="text-xs text-muted">
                    {{ Math.round((item.value / Math.max(summary.totalAmount, 1)) * 100) }}% от общей суммы
                  </p>
                </div>
              </div>

              <p class="shrink-0 text-sm font-semibold text-highlighted">
                {{ formatPrice(item.value) }} ₽
              </p>
            </div>
          </div>
        </div>

        <div v-else class="mt-5 rounded-2xl border border-dashed border-default p-6 text-sm text-muted">
          Пока нет данных для сводки.
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-default shadow-sm">
        <UTable :data="rows" :columns="columns" :loading="pending" empty="Расходы не найдены" class="w-full">
          <template #expenseDate-cell="{ row }">
            <div class="min-w-[120px] text-sm text-highlighted">
              {{ formatDate(row.original.expenseDate) }}
            </div>
          </template>

          <template #title-cell="{ row }">
            <div class="min-w-[220px]">
              <p class="font-medium text-highlighted">
                {{ row.original.title }}
              </p>
              <p class="text-xs text-muted">
                Создан {{ formatDate(row.original.createdAt) }}
              </p>
            </div>
          </template>

          <template #categoryName-cell="{ row }">
            <span
              class="inline-flex rounded-full border border-primary/15 bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
            >
              {{ row.original.categoryName }}
            </span>
          </template>

          <template #rentalPointLabel-cell="{ row }">
            <span class="text-sm text-highlighted">
              {{ row.original.rentalPointLabel || 'Без пункта' }}
            </span>
          </template>

          <template #amount-cell="{ row }">
            <span class="text-sm font-medium text-error">
              {{ formatPrice(row.original.amount) }} ₽
            </span>
          </template>

          <template #createdByName-cell="{ row }">
            <span class="text-sm text-highlighted">
              {{ row.original.createdByName || 'Не указан' }}
            </span>
          </template>

          <template #comment-cell="{ row }">
            <p class="max-w-[320px] whitespace-pre-wrap break-words text-sm text-muted">
              {{ row.original.comment || '—' }}
            </p>
          </template>

          <template #actions-cell="{ row }">
            <div class="flex justify-end">
              <UButton
                color="error"
                variant="ghost"
                size="sm"
                icon="i-lucide-trash-2"
                aria-label="Удалить расход"
                @click="askDeleteExpense(row.original)"
              />
            </div>
          </template>
        </UTable>
      </div>
    </div>

    <DatePickerModal v-model:open="isDatePickerOpen" v-model:dates="selectedDates" without-min-date />
    <ConfirmOperationModal v-model:open="isDeleteModalOpen" :operation="deleteExpenseOperation" />
  </section>
</template>
