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
    name: 'Выручка',
    color: '#f97316'
  }
}

const bookingsChartCategories = {
  bookings: {
    name: 'Брони',
    color: '#3b82f6'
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

const overviewCards = computed(() => {
  const overview = statistics.value?.overview

  if (!overview) {
    return []
  }

  return [
    {
      label: hasSelectedDates.value ? 'Выручка за период' : 'Общая выручка',
      value: `${formatPrice(overview.totalRevenue)} ₽`,
      hint: hasSelectedDates.value
        ? formattedSelectedDates.value
        : 'По активным, завершенным и просроченным броням',
      icon: 'i-lucide-wallet',
      accent: 'bg-primary/10 text-primary'
    },
    {
      label: hasSelectedDates.value ? 'Расходы за период' : 'Общие расходы',
      value: `${formatPrice(overview.totalExpenses)} ₽`,
      hint: hasSelectedDates.value
        ? 'Сумма расходов в выбранном диапазоне'
        : 'Сумма всех заведённых расходов',
      icon: 'i-lucide-credit-card',
      accent: 'bg-error/10 text-error'
    },
    {
      label: hasSelectedDates.value ? 'Броней в периоде' : 'Выручка за месяц',
      value: hasSelectedDates.value
        ? String(overview.totalBookings)
        : `${formatPrice(overview.currentMonthRevenue)} ₽`,
      hint: hasSelectedDates.value
        ? 'Все заявки, попавшие в выбранный диапазон'
        : overview.revenueGrowth === null
          ? 'Сравнение с прошлым месяцем пока недоступно'
          : `${overview.revenueGrowth > 0 ? '+' : ''}${overview.revenueGrowth}% к прошлому месяцу`,
      icon: hasSelectedDates.value ? 'i-lucide-calendar-range' : 'i-lucide-trending-up',
      accent: hasSelectedDates.value
        ? 'bg-primary/10 text-primary'
        : overview.revenueGrowth !== null && overview.revenueGrowth < 0
          ? 'bg-error/10 text-error'
          : 'bg-success/10 text-success'
    },
    {
      label: 'Средний чек',
      value: `${formatPrice(overview.averageCheck)} ₽`,
      hint: `Залогов в работе на ${formatPrice(overview.totalDeposits)} ₽`,
      icon: 'i-lucide-receipt',
      accent: 'bg-secondary/10 text-secondary'
    },
    {
      label: 'Активные брони',
      value: String(overview.activeBookings),
      hint: `${overview.pendingBookings} ожидают подтверждения`,
      icon: 'i-lucide-activity',
      accent: 'bg-primary/10 text-primary'
    },
    {
      label: 'Завершено',
      value: String(overview.completedBookings),
      hint: `Всего броней: ${overview.totalBookings}`,
      icon: 'i-lucide-check-check',
      accent: 'bg-success/10 text-success'
    },
    {
      label: 'Просрочено',
      value: String(overview.overdueBookings),
      hint: 'Брони, которые уже должны быть закрыты',
      icon: 'i-lucide-alarm-clock',
      accent: 'bg-error/10 text-error'
    },
    {
      label: 'Отменено',
      value: String(overview.cancelledBookings),
      hint: 'Полезно для контроля конверсии заявок',
      icon: 'i-lucide-circle-off',
      accent: 'bg-neutral-200 text-muted'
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
      bookings: items.reduce((total, item) => total + item.bookings, 0)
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

const categoryChartData = computed(() => {
  return categoryRevenueItems.value.map(category => category.revenue)
})

const categoryChartCategories = computed(() => {
  return Object.fromEntries(categoryRevenueItems.value.map((category, index) => [
    category.label,
    {
      name: category.label,
      color: profitChartColors[index % profitChartColors.length]
    }
  ]))
})

const pickupPoints = computed<AdminStatisticsPickupPointItem[]>(() => {
  return statistics.value?.pickupPoints.slice(0, 6) ?? []
})

const userProfits = computed<AdminStatisticsUserProfitItem[]>(() => {
  return statistics.value?.userProfits ?? []
})

const profitChartData = computed(() => {
  return userProfits.value.map(user => user.revenue)
})

const profitChartCategories = computed(() => {
  return Object.fromEntries(userProfits.value.map((user, index) => [
    user.label,
    {
      name: user.label,
      color: profitChartColors[index % profitChartColors.length]
    }
  ]))
})

const totalStatuses = computed(() => {
  return (statistics.value?.bookingsByStatus ?? []).reduce((total, item) => total + item.count, 0)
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
    ? `Динамика внутри периода ${formattedSelectedDates.value}. По оси X отображается до ${maxChartPoints.value} сгруппированных интервалов.`
    : `Динамика за последние 12 месяцев по подтвержденным и отработанным броням. По оси X отображается до ${maxChartPoints.value} сгруппированных интервалов.`
})

function clearDateRange() {
  startDateFilter.value = null
  endDateFilter.value = null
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
  <section class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <div class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <UIcon
            name="i-lucide-chart-column"
            class="size-4"
          />
          Аналитика админки
        </div>

        <div class="space-y-1">
          <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
            Статистика по арендам и выручке
          </h2>
          <p class="max-w-3xl text-sm text-muted">
            Выручка считается по активным, завершенным и просроченным броням. Диапазон дат фильтрует статистику по дате создания брони.
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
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
          variant="outline"
          icon="i-lucide-x"
          class="rounded-xl"
          @click="clearDateRange"
        >
          Сбросить период
        </UButton>

        <span
          v-if="updatedAtLabel"
          class="text-xs text-muted"
        >
          Обновлено: {{ updatedAtLabel }}
        </span>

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
      </div>
    </div>

    <div
      v-if="status === 'pending' && !statistics"
      class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      <div
        v-for="item in 6"
        :key="item"
        class="rounded-3xl border border-default bg-default p-5 shadow-sm"
      >
        <USkeleton class="mb-4 h-10 w-10 rounded-2xl" />
        <USkeleton class="mb-3 h-4 w-28" />
        <USkeleton class="mb-2 h-8 w-32" />
        <USkeleton class="h-4 w-full max-w-56" />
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
      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="card in overviewCards"
          :key="card.label"
          class="rounded-3xl border border-default bg-default p-5 shadow-sm"
        >
          <div class="space-y-4">
            <div
              class="flex size-11 items-center justify-center rounded-2xl"
              :class="card.accent"
            >
              <UIcon
                :name="card.icon"
                class="size-5"
              />
            </div>

            <div class="space-y-1">
              <p class="text-sm text-muted">
                {{ card.label }}
              </p>
              <p class="text-2xl font-semibold text-highlighted">
                {{ card.value }}
              </p>
              <p class="text-sm text-muted">
                {{ card.hint }}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
        <div class="mb-5 space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Выручка по категориям
          </h3>
          <p class="text-sm text-muted">
            Категории и подкатегории отсортированы по выручке.
          </p>
        </div>

        <ClientOnly v-if="categoryRevenueItems.length">
          <div class="chart-tooltip mb-5 flex justify-center">
            <DonutChart
              :data="categoryChartData"
              :categories="categoryChartCategories"
              :radius="0"
              :height="260"
              :arc-width="28"
              :pad-angle="0.02"
            >
              <template #tooltip="{ values }">
                <div
                  v-if="values"
                  class="text-sm"
                >
                  <p class="font-medium text-highlighted">{{ values.label }}</p>
                  <p class="mt-1 text-muted">{{ formatPrice(values[values.label]) }} ₽</p>
                </div>
              </template>
            </DonutChart>
          </div>

          <template #fallback>
            <USkeleton class="mx-auto mb-5 size-[220px] rounded-full" />
          </template>
        </ClientOnly>

        <UAccordion
          v-if="categoryRevenueItems.length"
          type="multiple"
          :items="categoryRevenueItems"
          :unmount-on-hide="false"
          class="grid gap-3 md:grid-cols-2"
          :ui="{
            item: 'rounded-2xl border border-default bg-default overflow-hidden',
            header: 'm-0',
            trigger: 'w-full px-4 py-3',
            body: 'px-4 pb-4 pt-0'
          }"
        >
          <template #default="{ item }">
            <div class="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
              <div class="flex min-w-0 items-center gap-3">
                <img
                  :src="`/categories-icons/${item.slug}.svg`"
                  :alt="item.label"
                  class="size-6 shrink-0 object-contain"
                  loading="lazy"
                >
                <p class="truncate text-sm font-semibold text-highlighted">
                  {{ item.label }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-3 text-sm">
                <span class="text-muted">{{ item.bookings }} броней</span>
                <span class="font-medium text-highlighted">{{ formatPrice(item.revenue) }} ₽</span>
              </div>
            </div>
          </template>

          <template #body="{ item }">
            <div class="divide-y divide-default border-t border-default">
              <div
                v-for="subCategory in item.subCategories"
                :key="subCategory.id"
                class="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <p class="min-w-0 truncate text-highlighted">
                  {{ subCategory.label }}
                </p>
                <div class="flex shrink-0 items-center gap-3">
                  <span class="text-muted">{{ subCategory.bookings }} броней</span>
                  <span class="font-medium text-highlighted">{{ formatPrice(subCategory.revenue) }} ₽</span>
                </div>
              </div>
            </div>
          </template>
        </UAccordion>

        <div
          v-else
          class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
        >
          Пока нет данных по выручке категорий.
        </div>
      </div>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
          <div class="mb-5 space-y-1">
            <h3 class="text-lg font-semibold text-highlighted">
              {{ revenueChartTitle }}
            </h3>
            <p class="text-sm text-muted">
              {{ revenueChartDescription }}
            </p>
          </div>

          <div
            v-if="revenueChartData.length"
            class="rounded-2xl border border-default/80 bg-neutral-50/60 p-3 sm:p-4"
          >
            <ClientOnly>
              <AreaChart
                :data="revenueChartData"
                :categories="chartCategories"
                :height="isMobile ? 280 : 360"
                :x-explicit-ticks="revenueChartTicks"
                :y-num-ticks="6"
                :x-formatter="formatXAxisTick"
                :y-formatter="formatYAxisTick"
                :line-width="3"
                :hide-legend="true"
                :x-grid-line="false"
                :y-grid-line="true"
              />

              <template #fallback>
                <USkeleton class="h-[280px] w-full rounded-2xl sm:h-[360px]" />
              </template>
            </ClientOnly>
          </div>

          <div class="mt-6 space-y-1">
            <h3 class="text-lg font-semibold text-highlighted">
              Количество броней
            </h3>
            <p class="text-sm text-muted">
              Тот же период, отдельная шкала.
            </p>
          </div>

          <div
            v-if="revenueChartData.length"
            class="mt-5 rounded-2xl border border-default/80 bg-neutral-50/60 p-3 sm:p-4"
          >
            <ClientOnly>
              <AreaChart
                :data="revenueChartData"
                :categories="bookingsChartCategories"
                :height="isMobile ? 220 : 280"
                :x-explicit-ticks="revenueChartTicks"
                :y-num-ticks="5"
                :x-formatter="formatXAxisTick"
                :y-formatter="formatBookingsAxisTick"
                :line-width="3"
                :hide-legend="true"
                :x-grid-line="false"
                :y-grid-line="true"
              />

              <template #fallback>
                <USkeleton class="h-[220px] w-full rounded-2xl sm:h-[280px]" />
              </template>
            </ClientOnly>
          </div>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
          <div class="mb-5 space-y-1">
            <h3 class="text-lg font-semibold text-highlighted">
              Статусы броней
            </h3>
            <p class="text-sm text-muted">
              Быстрый срез текущей структуры заказов.
            </p>
          </div>

          <div class="space-y-4">
            <div
              v-for="item in statistics.bookingsByStatus"
              :key="item.status"
              class="space-y-2"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <span
                    class="rounded-full border px-2.5 py-1 text-xs font-medium"
                    :class="statusStyleMap[item.status].badge"
                  >
                    {{ item.label }}
                  </span>
                </div>

                <span class="text-sm font-semibold text-highlighted">
                  {{ item.count }}
                </span>
              </div>

              <div class="h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  class="h-full rounded-full transition-all"
                  :class="statusStyleMap[item.status].bar"
                  :style="{ width: `${getStatusWidth(item)}%` }"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
        <div class="mb-5 space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Точки проката
          </h3>
          <p class="text-sm text-muted">
            Список отсортирован по выручке. Помогает быстро увидеть самые загруженные точки.
          </p>
        </div>

        <div
          v-if="pickupPoints.length"
          class="space-y-3"
        >
          <div
            v-for="point in pickupPoints"
            :key="point.id"
            class="rounded-2xl border border-default/80 bg-neutral-50/50 p-4"
          >
            <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div class="space-y-1">
                <p class="font-medium text-highlighted">
                  {{ point.label }}
                </p>
                <p class="text-sm text-muted">
                  Броней: {{ point.bookings }} · Активных: {{ point.activeBookings }}
                </p>
              </div>

              <div class="text-left lg:text-right">
                <p class="text-sm text-muted">
                  Выручка
                </p>
                <p class="text-lg font-semibold text-highlighted">
                  {{ formatPrice(point.revenue) }} ₽
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
        >
          Пока нет данных по точкам проката.
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
        <div class="mb-5 space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Прибыль по сотрудникам
          </h3>
          <p class="text-sm text-muted">
            Список ответственных сотрудников, отсортированный по выручке их броней.
          </p>
        </div>

        <div
          v-if="userProfits.length"
          class="grid items-center gap-6 lg:grid-cols-[280px_minmax(0,1fr)]"
        >
          <ClientOnly class="chart-tooltip">
            <DonutChart
              :data="profitChartData"
              :categories="profitChartCategories"
              :radius="0"
              :height="260"
              :arc-width="28"
              :pad-angle="0.02"
            >
              <template #tooltip="{ values }">
                <div
                  v-if="values"
                  class="text-sm"
                >
                  <p class="font-medium text-highlighted">{{ values.label }}</p>
                  <p class="mt-1 text-muted">{{ formatPrice(values[values.label]) }} ₽</p>
                </div>
              </template>
            </DonutChart>

            <template #fallback>
              <USkeleton class="mx-auto size-[220px] rounded-full" />
            </template>
          </ClientOnly>

          <div class="space-y-3">
            <div
              v-for="user in userProfits"
              :key="user.id"
              class="rounded-2xl border border-default/80 bg-neutral-50/50 p-4"
            >
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div class="space-y-1">
                  <p class="font-medium text-highlighted">
                    {{ user.label }}
                  </p>
                  <p class="text-sm text-muted">
                    Броней: {{ user.bookings }}
                  </p>
                </div>

                <div class="text-left sm:text-right">
                  <p class="text-sm text-muted">
                    Выручка
                  </p>
                  <p class="text-lg font-semibold text-highlighted">
                    {{ formatPrice(user.revenue) }} ₽
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
        >
          Пока нет данных по сотрудникам.
        </div>
      </div>
    </template>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
      without-min-date
    />
  </section>
</template>
