<script lang="ts" setup>
import type { AdminStaffKpiItem } from '#shared/types/admin/response/staff-kpi.response'

import { computed, toRef } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { fetchAdminStaffKpi } from '../api/staff-kpi.api'

const props = defineProps<{
  startDate: Date | null
  endDate: Date | null
}>()

const startDate = toRef(props, 'startDate')
const endDate = toRef(props, 'endDate')

const query = computed(() => ({
  startDate: startDate.value?.toISOString() ?? null,
  endDate: endDate.value?.toISOString() ?? null
}))

const {
  data,
  error,
  status,
  refresh
} = await useAsyncData(
  'admin-staff-kpi',
  () => fetchAdminStaffKpi(query.value),
  {
    watch: [startDate, endDate]
  }
)

const items = computed<AdminStaffKpiItem[]>(() => data.value?.items ?? [])
const maxRevenue = computed(() => Math.max(0, ...items.value.map(item => item.revenue + item.salesRevenue)))

function money(value: number) {
  return `${formatPrice(value)} ₽`
}

function percentOfMax(value: number, max: number) {
  if (!max) {
    return 0
  }

  return Math.max(4, Math.round((value / max) * 100))
}

function roleLabel(role: string) {
  if (role === 'Admin') {
    return 'Админ'
  }

  if (role === 'Employee') {
    return 'Сотрудник'
  }

  return role
}

function rateLabel(value: number | null) {
  return value === null ? '—' : `${value}%`
}

function daysLabel(value: number | null) {
  return value === null ? '—' : `${value} дн.`
}
</script>

<template>
  <article class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <h3 class="text-base font-semibold text-highlighted">
          KPI сотрудников
        </h3>
        <p class="text-sm text-muted">
          Все админы и сотрудники. Выручка аренды и продаж, залоги, конверсия и сроки закрытия.
        </p>
      </div>

      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-refresh-cw"
        size="sm"
        class="rounded-xl"
        :loading="status === 'pending'"
        @click="refresh()"
      >
        Обновить
      </UButton>
    </div>

    <div
      v-if="status === 'pending' && !items.length"
      class="space-y-3"
    >
      <USkeleton
        v-for="item in 3"
        :key="item"
        class="h-28 w-full rounded-2xl"
      />
    </div>

    <div
      v-else-if="error"
      class="rounded-2xl border border-error/30 bg-error/5 p-4 text-sm text-error"
    >
      {{ error.message || 'Не удалось загрузить KPI сотрудников.' }}
    </div>

    <div
      v-else-if="items.length"
      class="divide-y divide-default"
    >
      <div
        v-for="(user, index) in items"
        :key="user.id"
        class="flex items-start gap-3 py-4"
      >
        <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold tabular-nums text-muted">
          {{ index + 1 }}
        </span>

        <div class="min-w-0 flex-1 space-y-3">
          <div class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div class="min-w-0">
              <p class="break-words font-medium text-highlighted">
                {{ user.label }}
              </p>
              <p class="text-xs text-muted">
                {{ roleLabel(user.role) }}
              </p>
            </div>
            <div class="shrink-0 text-sm sm:text-right">
              <p class="font-semibold tabular-nums text-highlighted">
                {{ money(user.revenue) }}
              </p>
              <p class="text-xs text-muted">
                продажи {{ money(user.salesRevenue) }}
              </p>
            </div>
          </div>

          <div class="h-1.5 overflow-hidden rounded-full bg-elevated">
            <div
              class="h-full rounded-full bg-success"
              :style="{ width: `${percentOfMax(user.revenue + user.salesRevenue, maxRevenue)}%` }"
            />
          </div>

          <div class="grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:grid-cols-3 lg:grid-cols-4">
            <p class="text-muted">
              Брони <span class="font-medium text-highlighted">{{ user.bookings }}</span>
            </p>
            <p class="text-muted">
              Активные <span class="font-medium text-highlighted">{{ user.activeBookings }}</span>
            </p>
            <p class="text-muted">
              Закрытые <span class="font-medium text-highlighted">{{ user.completedBookings }}</span>
            </p>
            <p class="text-muted">
              Просрочки <span class="font-medium text-highlighted">{{ user.overdueBookings }}</span>
            </p>
            <p class="text-muted">
              Заявки <span class="font-medium text-highlighted">{{ user.pendingBookings }}</span>
            </p>
            <p class="text-muted">
              Отмены <span class="font-medium text-highlighted">{{ user.cancelledBookings }}</span>
            </p>
            <p class="text-muted">
              Ср. чек <span class="font-medium text-highlighted">{{ money(user.averageCheck) }}</span>
            </p>
            <p class="text-muted">
              Залоги <span class="font-medium text-highlighted">{{ money(user.heldDeposits) }}</span>
            </p>
            <p class="text-muted">
              Закрытие <span class="font-medium text-highlighted">{{ rateLabel(user.closedRate) }}</span>
            </p>
            <p class="text-muted">
              Конверсия <span class="font-medium text-highlighted">{{ rateLabel(user.conversionRate) }}</span>
            </p>
            <p class="text-muted">
              Ср. срок <span class="font-medium text-highlighted">{{ daysLabel(user.averageCloseDays) }}</span>
            </p>
            <p class="text-muted">
              Продажи <span class="font-medium text-highlighted">{{ user.sales }} · {{ money(user.averageSaleCheck) }}</span>
            </p>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      class="rounded-2xl border border-dashed border-default p-6 text-sm text-muted"
    >
      Пока нет сотрудников с ролями Admin или Employee.
    </div>
  </article>
</template>
