<script lang="ts" setup>
import type {
  AdminStatisticsPickupPointItem,
  AdminStatisticsResponse,
  AdminStatisticsStatusItem,
  AdminStatisticsUserProfitItem
} from '#shared/types/admin/response/statistics.response'

import { computed, ref } from 'vue'
import { useDevice } from '#imports'
import { BookingStatus } from '#shared/enums/bookings'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { buildGroupedChartLabel, groupSequentialItemsByLimit } from '~/common/utils/chart-groups'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminStatistics } from '../api/statistics.api'

const { isMobile } = useDevice()
const isDatePickerOpen = ref(false)
const startDateFilter = ref<Date | null>(null)
const endDateFilter = ref<Date | null>(null)

const selectedDates = computed({
  get() {
    return {
      startDate: startDateFilter.value,
      endDate: endDateFilter.value
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    startDateFilter.value = value.startDate
    endDateFilter.value = value.endDate
  }
})

const hasSelectedDates = computed(() => {
  return Boolean(startDateFilter.value || endDateFilter.value)
})
const maxChartPoints = computed(() => isMobile ? 10 : 20)

const formattedSelectedDates = computed(() => {
  return formatDateRange({
    startDate: startDateFilter.value,
    endDate: endDateFilter.value,
    emptyLabel: 'Выберите период',
    month: 'long'
  })
})

const statisticsQuery = computed(() => ({
  startDate: startDateFilter.value?.toISOString() ?? null,
  endDate: endDateFilter.value?.toISOString() ?? null
}))

const {
  data,
  error,
  status,
  refresh
} = await useAsyncData(
  'admin-statistics',
  () => fetchAdminStatistics(statisticsQuery.value),
  {
    watch: [startDateFilter, endDateFilter]
  }
)

const statistics = computed<AdminStatisticsResponse | null>(() => data.value ?? null)

const chartCategories = {
  revenue: {
    name: 'Аренда',
    color: '#f97316'
  },
  salesRevenue: {
    name: 'Продажи',
    color: '#22c55e'
  }
}

const bookingsChartCategories = {
  bookings: {
    name: 'Брони',
    color: '#3b82f6'
  },
  sales: {
    name: 'Продажи',
    color: '#22c55e'
  }
}

const statusStyleMap: Record<BookingStatus, { bar: string, badge: string }> = {
  [BookingStatus.SiteRequest]: {
    bar: 'bg-warning',
    badge: 'border-warning/30 bg-warning/10 text-warning'
  },
  [BookingStatus.InProgress]: {
    bar: 'bg-primary',
    badge: 'border-primary/20 bg-primary/10 text-primary'
  },
  [BookingStatus.Booked]: {
    bar: 'bg-info',
    badge: 'border-info/30 bg-info/10 text-info'
  },
  [BookingStatus.Cancelled]: {
    bar: 'bg-neutral-400',
    badge: 'border-default bg-elevated text-muted'
  },
  [BookingStatus.Closed]: {
    bar: 'bg-success',
    badge: 'border-success/30 bg-success/10 text-success'
  },
  [BookingStatus.Overdue]: {
    bar: 'bg-error',
    badge: 'border-error/30 bg-error/10 text-error'
  }
}

function money(value: number) {
  return `${formatPrice(value)} ₽`
}

function growthBadgeClass(growth: number | null) {
  if (growth === null || growth === 0) {
    return 'bg-elevated text-muted'
  }

  return growth > 0 ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
}

function percentOfMax(value: number, max: number) {
  if (!max || value <= 0) {
    return 0
  }

  return Math.max(6, Math.round((value / max) * 100))
}

const primaryMetrics = computed(() => {
  const overview = statistics.value?.overview

  if (!overview) {
    return []
  }

  const totalRevenue = overview.totalRevenue + overview.totalSalesRevenue
  const netProfit = totalRevenue - overview.totalExpenses
  const growth = overview.revenueGrowth

  return [
    {
      label: hasSelectedDates.value ? 'Выручка за период' : 'Выручка',
      value: money(totalRevenue),
      hint: hasSelectedDates.value
        ? formattedSelectedDates.value
        : `Этот месяц ${money(overview.currentMonthRevenue)}`,
      icon: 'i-lucide-wallet',
      accent: 'bg-primary/10 text-primary',
      badge: !hasSelectedDates.value && growth !== null
        ? `${growth > 0 ? '+' : ''}${growth}% к прошлому месяцу`
        : null,
      badgeClass: growthBadgeClass(growth)
    },
    {
      label: hasSelectedDates.value ? 'Расходы за период' : 'Расходы',
      value: money(overview.totalExpenses),
      hint: hasSelectedDates.value
        ? 'Сумма расходов в выбранном диапазоне'
        : 'Все заведённые расходы',
      icon: 'i-lucide-credit-card',
      accent: 'bg-error/10 text-error',
      badge: null,
      badgeClass: ''
    },
    {
      label: hasSelectedDates.value ? 'Прибыль за период' : 'Прибыль',
      value: money(netProfit),
      hint: 'Аренда и продажи минус расходы',
      icon: 'i-lucide-scale',
      accent: netProfit < 0 ? 'bg-error/10 text-error' : 'bg-success/10 text-success',
      badge: null,
      badgeClass: ''
    },
    {
      label: 'Средний чек',
      value: money(overview.averageCheck),
      hint: `Залоги ${money(overview.totalDeposits)}`,
      icon: 'i-lucide-receipt',
      accent: 'bg-info/10 text-info',
      badge: null,
      badgeClass: ''
    }
  ]
})

const operationMetrics = computed(() => {
  const overview = statistics.value?.overview

  if (!overview) {
    return []
  }

  return [
    {
      label: 'Брони',
      value: String(overview.totalBookings),
      hint: hasSelectedDates.value ? 'В выбранном периоде' : 'За всё время',
      valueClass: 'text-highlighted'
    },
    {
      label: 'Активные',
      value: String(overview.activeBookings),
      hint: `${overview.pendingBookings} ждут подтверждения`,
      valueClass: 'text-highlighted'
    },
    {
      label: 'Закрытые',
      value: String(overview.completedBookings),
      hint: `${overview.cancelledBookings} отменено`,
      valueClass: 'text-highlighted'
    },
    {
      label: 'Просроченные',
      value: String(overview.overdueBookings),
      hint: 'Нужно закрыть',
      valueClass: overview.overdueBookings > 0 ? 'text-error' : 'text-highlighted'
    }
  ]
})

const salesMetrics = computed(() => {
  const overview = statistics.value?.overview

  if (!overview) {
    return []
  }

  return [
    {
      label: 'Продажи',
      value: String(overview.totalSales),
      hint: hasSelectedDates.value ? 'В выбранном периоде' : 'За всё время',
      valueClass: 'text-highlighted'
    },
    {
      label: 'Продано',
      value: String(overview.soldSales),
      hint: `${overview.pendingSales} заявок с сайта`,
      valueClass: 'text-highlighted'
    },
    {
      label: 'Выручка продаж',
      value: money(overview.totalSalesRevenue),
      hint: 'Сумма проданных заказов',
      valueClass: 'text-highlighted'
    },
    {
      label: 'Средний чек продажи',
      value: money(overview.averageSaleCheck),
      hint: 'По статусу «Продано»',
      valueClass: 'text-highlighted'
    }
  ]
})

const revenueChartData = computed(() => {
  const revenueDynamics = statistics.value?.revenueDynamics ?? []
  const groupedRevenueDynamics = groupSequentialItemsByLimit(revenueDynamics, maxChartPoints.value)

  return groupedRevenueDynamics.map((items) => {
    const firstItem = items[0]!
    const lastItem = items[items.length - 1]!

    return {
      label: buildGroupedChartLabel(firstItem.label, lastItem.label),
      revenue: items.reduce((total, item) => total + item.revenue, 0),
      salesRevenue: items.reduce((total, item) => total + item.salesRevenue, 0),
      bookings: items.reduce((total, item) => total + item.bookings, 0),
      sales: items.reduce((total, item) => total + item.sales, 0)
    }
  })
})
const revenueChartTicks = computed(() => {
  return revenueChartData.value.map((_, index) => index)
})

const profitChartColors = ['#f97316', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#eab308', '#14b8a6', '#64748b']

const categoryRevenueItems = computed(() => {
  return (statistics.value?.revenueByCategory ?? []).map(category => ({
    value: category.id,
    ...category
  }))
})

const categoryRevenueTotal = computed(() => {
  return categoryRevenueItems.value.reduce((total, category) => total + category.revenue, 0)
})

const categoryChartSlices = computed(() => {
  const items = categoryRevenueItems.value.map(category => ({
    label: category.label,
    revenue: category.revenue
  }))

  if (items.length <= 6) {
    return items
  }

  const restRevenue = items.slice(5).reduce((total, category) => total + category.revenue, 0)

  return [
    ...items.slice(0, 5),
    {
      label: 'Остальные',
      revenue: restRevenue
    }
  ]
})

const categoryChartData = computed(() => {
  return categoryChartSlices.value.map(category => category.revenue)
})

const categoryChartCategories = computed(() => {
  return Object.fromEntries(categoryChartSlices.value.map((category, index) => [
    category.label,
    {
      name: category.label,
      color: profitChartColors[index % profitChartColors.length]
    }
  ]))
})

const maxCategoryRevenue = computed(() => {
  return Math.max(0, ...categoryRevenueItems.value.map(category => category.revenue))
})

const pickupPoints = computed<AdminStatisticsPickupPointItem[]>(() => {
  return statistics.value?.pickupPoints.slice(0, 6) ?? []
})

const userProfits = computed<AdminStatisticsUserProfitItem[]>(() => {
  return statistics.value?.userProfits ?? []
})

const maxPickupRevenue = computed(() => {
  return Math.max(0, ...pickupPoints.value.map(point => point.revenue))
})

const maxUserRevenue = computed(() => {
  return Math.max(0, ...userProfits.value.map(user => user.revenue))
})

const totalStatuses = computed(() => {
  return (statistics.value?.bookingsByStatus ?? []).reduce((total, item) => total + item.count, 0)
})

const statusChartColors: Record<BookingStatus, string> = {
  [BookingStatus.SiteRequest]: '#eab308',
  [BookingStatus.InProgress]: '#f97316',
  [BookingStatus.Booked]: '#3b82f6',
  [BookingStatus.Cancelled]: '#94a3b8',
  [BookingStatus.Closed]: '#22c55e',
  [BookingStatus.Overdue]: '#ef4444'
}

const statusChartItems = computed(() => {
  return (statistics.value?.bookingsByStatus ?? []).filter(item => item.count > 0)
})

const statusChartData = computed(() => {
  return statusChartItems.value.map(item => item.count)
})

const statusChartCategories = computed(() => {
  return Object.fromEntries(statusChartItems.value.map(item => [
    item.label,
    {
      name: item.label,
      color: statusChartColors[item.status]
    }
  ]))
})

const updatedAtLabel = computed(() => {
  if (!statistics.value?.generatedAt) {
    return ''
  }

  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(statistics.value.generatedAt))
})

const revenueChartTitle = computed(() => {
  return hasSelectedDates.value ? 'Выручка в выбранном диапазоне' : 'Выручка по месяцам'
})

const revenueChartDescription = computed(() => {
  return hasSelectedDates.value
    ? `Интервалы внутри периода ${formattedSelectedDates.value}`
    : 'Последние 12 месяцев: аренда и проданные заказы'
})

function clearDateRange() {
  startDateFilter.value = null
  endDateFilter.value = null
}

function categoryColor(label: string) {
  const index = categoryRevenueItems.value.findIndex(category => category.label === label)

  return profitChartColors[(index < 0 ? 0 : index) % profitChartColors.length] ?? profitChartColors[0]
}

function shareOf(value: number, total: number) {
  if (!total || value <= 0) {
    return 0
  }

  return Math.round((value / total) * 100)
}

function getStatusPercent(item: AdminStatisticsStatusItem) {
  return shareOf(item.count, totalStatuses.value)
}

function getStatusWidth(item: AdminStatisticsStatusItem) {
  if (!totalStatuses.value || item.count === 0) {
    return 0
  }

  return Math.max(6, Math.round((item.count / totalStatuses.value) * 100))
}

function formatBookingsAxisTick(value: number) {
  if (typeof value !== 'number') {
    return ''
  }

  return String(Math.round(value))
}

function formatYAxisTick(value: number) {
  if (typeof value !== 'number') {
    return ''
  }

  return `${formatPrice(value)} ₽`
}

function formatXAxisTick(value: number | Date) {
  if (!revenueChartData.value.length) {
    return ''
  }

  const resolvedIndex = Math.max(
    0,
    Math.min(
      revenueChartData.value.length - 1,
      Math.round(typeof value === 'number' ? value : 0)
    )
  )

  return revenueChartData.value[resolvedIndex]?.label ?? ''
}
</script>

<template>
  <section
    class="space-y-4 sm:space-y-5"
    :aria-busy="status === 'pending'"
  >
    <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div class="max-w-2xl space-y-1">
        <h2 class="text-xl font-semibold tracking-tight text-highlighted sm:text-2xl">
          Обзор аренд
        </h2>
        <p class="text-sm leading-6 text-muted">
          Выручка считается по активным, завершённым и просроченным броням. Период фильтрует данные по дате создания брони.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-calendar-days"
          class="rounded-xl"
          @click="isDatePickerOpen = true"
        >
          {{ formattedSelectedDates }}
        </UButton>

        <UButton
          v-if="hasSelectedDates"
          color="neutral"
          variant="ghost"
          icon="i-lucide-x"
          class="rounded-xl"
          @click="clearDateRange"
        >
          Сбросить
        </UButton>

        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-refresh-cw"
          :loading="status === 'pending'"
          class="rounded-xl"
          @click="refresh()"
        >
          Обновить
        </UButton>

        <p
          v-if="updatedAtLabel"
          class="basis-full text-xs text-muted sm:basis-auto sm:pl-1"
        >
          Обновлено {{ updatedAtLabel }}
        </p>
      </div>
    </div>

    <div
      v-if="status === 'pending' && !statistics"
      class="space-y-4"
    >
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="item in 4"
          :key="item"
          class="rounded-3xl border border-default bg-default p-5 shadow-sm"
        >
          <USkeleton class="mb-6 h-10 w-10 rounded-2xl" />
          <USkeleton class="mb-3 h-3 w-24" />
          <USkeleton class="mb-2 h-8 w-32" />
          <USkeleton class="h-4 w-full max-w-40" />
        </div>
      </div>
      <USkeleton class="h-28 w-full rounded-3xl" />
      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
        <USkeleton class="h-[460px] rounded-3xl" />
        <USkeleton class="h-[460px] rounded-3xl" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="rounded-3xl border border-error/20 bg-error/5 p-6 shadow-sm"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <p class="text-base font-semibold text-highlighted">
            Не удалось загрузить статистику
          </p>
          <p class="text-sm text-muted">
            {{ error.message || 'Попробуйте обновить страницу или повторить запрос чуть позже.' }}
          </p>
        </div>

        <UButton
          color="error"
          variant="soft"
          icon="i-lucide-refresh-cw"
          class="rounded-xl"
          @click="refresh()"
        >
          Повторить
        </UButton>
      </div>
    </div>

    <template v-else-if="statistics">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="card in primaryMetrics"
          :key="card.label"
          class="rounded-3xl border border-default bg-default p-5 shadow-sm transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              {{ card.label }}
            </p>
            <div
              class="flex size-10 shrink-0 items-center justify-center rounded-2xl"
              :class="card.accent"
            >
              <UIcon
                :name="card.icon"
                class="size-5"
                aria-hidden="true"
              />
            </div>
          </div>

          <p class="mt-5 text-2xl font-semibold tracking-tight text-highlighted tabular-nums sm:text-3xl">
            {{ card.value }}
          </p>

          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span
              v-if="card.badge"
              class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
              :class="card.badgeClass"
            >
              {{ card.badge }}
            </span>
            <p class="text-sm text-muted">
              {{ card.hint }}
            </p>
          </div>
        </article>
      </div>

      <div class="grid grid-cols-2 overflow-hidden rounded-3xl border border-default bg-default shadow-sm lg:grid-cols-4">
        <div
          v-for="(metric, index) in operationMetrics"
          :key="metric.label"
          class="p-4 sm:p-5"
          :class="[
            index < 2 ? 'border-b border-default lg:border-b-0' : '',
            index === 0 || index === 2 ? 'border-r border-default' : '',
            index === 1 ? 'lg:border-r lg:border-default' : ''
          ]"
        >
          <p class="text-xs font-medium uppercase tracking-wide text-muted">
            {{ metric.label }}
          </p>
          <p
            class="mt-2 text-2xl font-semibold tracking-tight tabular-nums"
            :class="metric.valueClass"
          >
            {{ metric.value }}
          </p>
          <p class="mt-1 text-sm text-muted">
            {{ metric.hint }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-2 overflow-hidden rounded-3xl border border-default bg-default shadow-sm lg:grid-cols-4">
        <div
          v-for="(metric, index) in salesMetrics"
          :key="metric.label"
          class="p-4 sm:p-5"
          :class="[
            index < 2 ? 'border-b border-default lg:border-b-0' : '',
            index === 0 || index === 2 ? 'border-r border-default' : '',
            index === 1 ? 'lg:border-r lg:border-default' : ''
          ]"
        >
          <p class="text-xs font-medium uppercase tracking-wide text-muted">
            {{ metric.label }}
          </p>
          <p
            class="mt-2 text-2xl font-semibold tracking-tight tabular-nums"
            :class="metric.valueClass"
          >
            {{ metric.value }}
          </p>
          <p class="mt-1 text-sm text-muted">
            {{ metric.hint }}
          </p>
        </div>
      </div>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.85fr)]">
        <article class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="mb-4 space-y-1">
            <h3 class="text-base font-semibold text-highlighted">
              {{ revenueChartTitle }}
            </h3>
            <p class="text-sm text-muted">
              {{ revenueChartDescription }}
            </p>
          </div>

          <div
            v-if="revenueChartData.length"
            class="rounded-2xl bg-elevated/70 p-2 sm:p-4"
          >
            <ClientOnly>
              <AreaChart
                :data="revenueChartData"
                :categories="chartCategories"
                :height="isMobile ? 260 : 320"
                :x-explicit-ticks="revenueChartTicks"
                :y-num-ticks="5"
                :x-formatter="formatXAxisTick"
                :y-formatter="formatYAxisTick"
                :line-width="2.5"
                :hide-legend="false"
                :x-grid-line="false"
                :y-grid-line="true"
              />

              <template #fallback>
                <USkeleton class="h-[260px] w-full rounded-2xl sm:h-[320px]" />
              </template>
            </ClientOnly>
          </div>

          <div
            v-else
            class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
          >
            За этот период нет данных по выручке.
          </div>

          <div class="mt-6 mb-4 flex items-end justify-between gap-3">
            <div class="space-y-1">
              <h3 class="text-base font-semibold text-highlighted">
                Количество заказов
              </h3>
              <p class="text-sm text-muted">
                Брони и продажи за тот же период.
              </p>
            </div>
          </div>

          <div
            v-if="revenueChartData.length"
            class="rounded-2xl bg-elevated/70 p-2 sm:p-4"
          >
            <ClientOnly>
              <AreaChart
                :data="revenueChartData"
                :categories="bookingsChartCategories"
                :height="isMobile ? 200 : 240"
                :x-explicit-ticks="revenueChartTicks"
                :y-num-ticks="4"
                :x-formatter="formatXAxisTick"
                :y-formatter="formatBookingsAxisTick"
                :line-width="2.5"
                :hide-legend="false"
                :x-grid-line="false"
                :y-grid-line="true"
              />

              <template #fallback>
                <USkeleton class="h-[200px] w-full rounded-2xl sm:h-[240px]" />
              </template>
            </ClientOnly>
          </div>
        </article>

        <article class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="mb-5 space-y-1">
            <h3 class="text-base font-semibold text-highlighted">
              Статусы броней
            </h3>
            <p class="text-sm text-muted">
              Доля каждого статуса в текущей выборке.
            </p>
          </div>

          <div class="space-y-6">
            <ClientOnly
              v-if="statusChartItems.length"
              class="chart-tooltip mx-auto block w-[168px]"
            >
              <DonutChart
                :data="statusChartData"
                :categories="statusChartCategories"
                :radius="0"
                :height="168"
                :arc-width="18"
                :pad-angle="0.03"
              >
                <template #tooltip="{ values }">
                  <div
                    v-if="values"
                    class="text-sm"
                  >
                    <p class="font-medium text-highlighted">
                      {{ values.label }}
                    </p>
                    <p class="mt-1 text-muted">
                      {{ values[values.label] }}
                    </p>
                  </div>
                </template>
              </DonutChart>

              <template #fallback>
                <USkeleton class="mx-auto size-40 rounded-full" />
              </template>
            </ClientOnly>

            <div class="space-y-3">
              <div
                v-for="item in statistics.bookingsByStatus"
                :key="item.status"
              >
                <div class="flex items-center gap-2">
                  <span
                    class="size-2.5 shrink-0 rounded-full"
                    :class="statusStyleMap[item.status].bar"
                    aria-hidden="true"
                  />
                  <span class="min-w-0 flex-1 truncate text-sm font-medium text-highlighted">
                    {{ item.label }}
                  </span>
                  <span class="text-xs tabular-nums text-muted">
                    {{ getStatusPercent(item) }}%
                  </span>
                  <span class="w-8 text-right text-sm font-semibold tabular-nums text-highlighted">
                    {{ item.count }}
                  </span>
                </div>
                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div
                    class="h-full rounded-full motion-reduce:transition-none"
                    :class="statusStyleMap[item.status].bar"
                    :style="{ width: `${getStatusWidth(item)}%` }"
                  />
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      <article class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="mb-5 space-y-1">
          <h3 class="text-base font-semibold text-highlighted">
            Выручка по категориям
          </h3>
          <p class="text-sm text-muted">
            Категории и подкатегории отсортированы по выручке.
          </p>
        </div>

        <div
          v-if="categoryRevenueItems.length"
          class="grid gap-6 xl:grid-cols-[240px_minmax(0,1fr)] xl:items-start"
        >
          <ClientOnly class="chart-tooltip xl:sticky xl:top-4">
            <DonutChart
              :data="categoryChartData"
              :categories="categoryChartCategories"
              :radius="0"
              :height="220"
              :arc-width="24"
              :pad-angle="0.03"
            >
              <template #tooltip="{ values }">
                <div
                  v-if="values"
                  class="text-sm"
                >
                  <p class="font-medium text-highlighted">
                    {{ values.label }}
                  </p>
                  <p class="mt-1 text-muted">
                    {{ formatPrice(values[values.label]) }} ₽
                  </p>
                </div>
              </template>
            </DonutChart>

            <template #fallback>
              <USkeleton class="mx-auto size-[220px] rounded-full" />
            </template>
          </ClientOnly>

          <UAccordion
            type="multiple"
            :items="categoryRevenueItems"
            :unmount-on-hide="false"
            :ui="{
              item: 'border-b border-default last:border-b-0',
              header: 'm-0',
              trigger: 'w-full items-start gap-3 py-3',
              body: 'pb-3 pt-0'
            }"
          >
            <template #default="{ item }">
              <div class="min-w-0 flex-1 text-left">
                <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div class="flex min-w-0 items-center gap-2">
                    <span
                      class="size-2.5 shrink-0 rounded-full"
                      :style="{ backgroundColor: categoryColor(item.label) }"
                      aria-hidden="true"
                    />
                    <img
                      :src="`/categories-icons/${item.slug}.svg`"
                      :alt="item.label"
                      class="size-6 shrink-0 object-contain"
                      loading="lazy"
                    >
                    <p class="min-w-0 break-words text-sm font-semibold text-highlighted">
                      {{ item.label }}
                    </p>
                  </div>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 pl-5 text-sm sm:shrink-0 sm:pl-0">
                    <span class="text-muted">{{ item.bookings }} броней</span>
                    <span class="text-muted">{{ shareOf(item.revenue, categoryRevenueTotal) }}%</span>
                    <span class="font-semibold tabular-nums text-highlighted">{{ formatPrice(item.revenue) }} ₽</span>
                  </div>
                </div>
                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div
                    class="h-full rounded-full"
                    :style="{
                      width: `${percentOfMax(item.revenue, maxCategoryRevenue)}%`,
                      backgroundColor: categoryColor(item.label)
                    }"
                  />
                </div>
              </div>
            </template>

            <template #body="{ item }">
              <div class="space-y-3 border-t border-default pt-3">
                <div
                  v-for="subCategory in item.subCategories"
                  :key="subCategory.id"
                  class="pl-5"
                >
                  <div class="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <p class="min-w-0 break-words text-highlighted">
                      {{ subCategory.label }}
                    </p>
                    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 sm:shrink-0">
                      <span class="text-muted">{{ subCategory.bookings }} броней</span>
                      <span class="font-medium tabular-nums text-highlighted">{{ formatPrice(subCategory.revenue) }} ₽</span>
                    </div>
                  </div>
                  <div class="mt-2 h-1 overflow-hidden rounded-full bg-elevated">
                    <div
                      class="h-full rounded-full bg-primary/70"
                      :style="{ width: `${percentOfMax(subCategory.revenue, item.revenue)}%` }"
                    />
                  </div>
                </div>
              </div>
            </template>
          </UAccordion>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
        >
          Пока нет данных по выручке категорий.
        </div>
      </article>

      <div class="grid gap-4 xl:grid-cols-2">
        <article class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="mb-2 space-y-1">
            <h3 class="text-base font-semibold text-highlighted">
              Точки проката
            </h3>
            <p class="text-sm text-muted">
              Топ по выручке. Так видно самые загруженные точки.
            </p>
          </div>

          <div
            v-if="pickupPoints.length"
            class="divide-y divide-default"
          >
            <div
              v-for="(point, index) in pickupPoints"
              :key="point.id"
              class="flex items-start gap-3 py-4"
            >
              <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold tabular-nums text-muted">
                {{ index + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <p class="min-w-0 break-words font-medium text-highlighted">
                    {{ point.label }}
                  </p>
                  <p class="shrink-0 text-sm font-semibold tabular-nums text-highlighted">
                    {{ formatPrice(point.revenue) }} ₽
                  </p>
                </div>
                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div
                    class="h-full rounded-full bg-primary"
                    :style="{ width: `${percentOfMax(point.revenue, maxPickupRevenue)}%` }"
                  />
                </div>
                <p class="mt-1.5 text-xs text-muted">
                  Броней {{ point.bookings }} · активных {{ point.activeBookings }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-else
            class="mt-4 rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
          >
            Пока нет данных по точкам проката.
          </div>
        </article>

        <article class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="mb-2 space-y-1">
            <h3 class="text-base font-semibold text-highlighted">
              Прибыль по сотрудникам
            </h3>
            <p class="text-sm text-muted">
              Ответственные сотрудники, отсортированные по выручке их броней.
            </p>
          </div>

          <div
            v-if="userProfits.length"
            class="divide-y divide-default"
          >
            <div
              v-for="(user, index) in userProfits"
              :key="user.id"
              class="flex items-start gap-3 py-4"
            >
              <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold tabular-nums text-muted">
                {{ index + 1 }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <p class="min-w-0 break-words font-medium text-highlighted">
                    {{ user.label }}
                  </p>
                  <p class="shrink-0 text-sm font-semibold tabular-nums text-highlighted">
                    {{ formatPrice(user.revenue) }} ₽
                  </p>
                </div>
                <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
                  <div
                    class="h-full rounded-full bg-success"
                    :style="{ width: `${percentOfMax(user.revenue, maxUserRevenue)}%` }"
                  />
                </div>
                <p class="mt-1.5 text-xs text-muted">
                  Броней {{ user.bookings }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-else
            class="mt-4 rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
          >
            Пока нет данных по сотрудникам.
          </div>
        </article>
      </div>
    </template>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
      without-min-date
    />
  </section>
</template>
