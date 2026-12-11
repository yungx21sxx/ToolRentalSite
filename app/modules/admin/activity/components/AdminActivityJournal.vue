<script lang="ts" setup>
import type {
  ActivityActionName,
  ActivityEntityTypeName
} from '#shared/types/admin/dto/activity-query.dto'
import type { ActivityLogItem, ActivitySummary } from '#shared/types/admin/response/activity.response'

import { computed, ref } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange, formatDateTime } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminActivity } from '../api/activity.api'
import {
  activityActionLabels,
  activityActionOptions,
  activityEntityLabels,
  activityEntityOptions,
  ADMIN_ACTIVITY_TABLE_KEY,
  adminActivityTableColumns
} from '../constants/activity-table'

const isDatePickerOpen = ref(false)
const startDate = ref<string | null>(null)
const endDate = ref<string | null>(null)
const selectedActions = ref<ActivityActionName[]>([])
const selectedEntityTypes = ref<ActivityEntityTypeName[]>([])
const actorId = ref<string | null>(null)

const requestBody = computed(() => ({
  startDate: startDate.value,
  endDate: endDate.value,
  actions: selectedActions.value,
  entityTypes: selectedEntityTypes.value,
  actorId: actorId.value
}))

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_ACTIVITY_TABLE_KEY,
  () => fetchAdminActivity(requestBody.value),
  {
    watch: [requestBody]
  }
)

const rows = computed(() => data.value?.items ?? [])
const columns = computed(() => [...adminActivityTableColumns])
const summary = computed<ActivitySummary>(() => {
  return data.value?.summary ?? {
    total: 0,
    created: 0,
    updated: 0,
    deleted: 0,
    statusChanged: 0
  }
})
const actorOptions = computed(() => {
  return [
    { label: 'Все сотрудники', value: 'all' },
    ...(data.value?.actors ?? []).map(actor => ({
      label: `${actor.name} · ${actor.role === 'Admin' ? 'Администратор' : 'Сотрудник'}`,
      value: actor.id
    }))
  ]
})
const actorModel = computed({
  get: () => actorId.value ?? 'all',
  set: (value: string | number | null) => {
    actorId.value = typeof value === 'string' && value !== 'all' ? value : null
  }
})
const hasActiveFilters = computed(() => {
  return Boolean(
    selectedActions.value.length
    || selectedEntityTypes.value.length
    || actorId.value
    || startDate.value
    || endDate.value
  )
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
    startDate.value = value.startDate ? formatDateForInput(value.startDate) : null
    endDate.value = value.endDate ? formatDateForInput(value.endDate) : null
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
const summaryCards = computed(() => {
  const changesHint = summary.value.statusChanged
    ? `В том числе смен статуса: ${summary.value.statusChanged}`
    : 'Правки без смены статуса'

  return [
    {
      label: 'События за период',
      value: summary.value.total,
      hint: formattedSelectedDates.value === 'Выбрать период' ? 'За всё время' : formattedSelectedDates.value,
      icon: 'i-lucide-scroll-text',
      accent: 'bg-primary/10 text-primary'
    },
    {
      label: 'Создания',
      value: summary.value.created,
      hint: 'Новые записи',
      icon: 'i-lucide-plus',
      accent: 'bg-success/10 text-success'
    },
    {
      label: 'Изменения',
      value: summary.value.updated,
      hint: changesHint,
      icon: 'i-lucide-pencil',
      accent: 'bg-warning/10 text-warning'
    },
    {
      label: 'Удаления',
      value: summary.value.deleted,
      hint: 'Удалённые записи',
      icon: 'i-lucide-trash-2',
      accent: 'bg-error/10 text-error'
    }
  ]
})

function actionBadgeClass(action: ActivityActionName) {
  if (action === 'Create') {
    return 'border-success/30 bg-success/10 text-success'
  }

  if (action === 'Delete') {
    return 'border-error/30 bg-error/10 text-error'
  }

  if (action === 'StatusChange') {
    return 'border-info/30 bg-info/10 text-info'
  }

  return 'border-warning/30 bg-warning/10 text-warning'
}

function previewLabel(value: string) {
  if (value.length <= 50) {
    return value
  }

  return `${value.slice(0, 50)}…`
}

function activityHref(item: ActivityLogItem) {
  if (item.action === 'Delete') {
    return null
  }

  if (item.entityType === 'Booking') {
    return `/admin/bookings/${item.entityId}`
  }

  if (item.entityType === 'User') {
    return `/admin/users/${item.entityId}`
  }

  if (item.entityType === 'SaleOrder') {
    return `/admin/sales/${item.entityId}`
  }

  if (item.entityType === 'Product') {
    return `/admin/product/${item.entityId}`
  }

  return null
}

function resetFilters() {
  selectedActions.value = []
  selectedEntityTypes.value = []
  actorId.value = null
  startDate.value = null
  endDate.value = null
}
</script>

<template>
  <section class="space-y-6">
    <div class="space-y-2">
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Журнал действий
      </h2>
      <p class="text-sm text-muted">
        Создание, изменение и удаление в CRM: кто из администраторов или сотрудников это сделал и когда.
      </p>
    </div>

    <div class="rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <UFormField label="Тип операции">
          <USelectMenu
            v-model="selectedActions"
            :items="activityActionOptions"
            value-key="value"
            label-key="label"
            multiple
            placeholder="Все операции"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Объект">
          <USelectMenu
            v-model="selectedEntityTypes"
            :items="activityEntityOptions"
            value-key="value"
            label-key="label"
            multiple
            placeholder="Все объекты"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Сотрудник">
          <USelect
            v-model="actorModel"
            :items="actorOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Период">
          <UButton
            color="neutral"
            variant="outline"
            class="w-full justify-between rounded-xl"
            @click="isDatePickerOpen = true"
          >
            <span class="truncate">{{ formattedSelectedDates }}</span>
            <UIcon name="i-lucide-calendar-range" class="size-4 shrink-0" />
          </UButton>
        </UFormField>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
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
          @click="resetFilters"
        >
          Сбросить фильтры
        </UButton>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="card in summaryCards"
        :key="card.label"
        class="rounded-2xl border border-default bg-default p-5 shadow-sm"
      >
        <div class="flex items-start justify-between gap-3">
          <p class="text-sm text-muted">
            {{ card.label }}
          </p>
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-xl"
            :class="card.accent"
          >
            <UIcon :name="card.icon" class="size-4" />
          </span>
        </div>
        <p class="mt-3 text-3xl font-semibold text-highlighted">
          {{ card.value }}
        </p>
        <p class="mt-2 text-sm text-muted">
          {{ card.hint }}
        </p>
      </div>
    </div>

    <div
      v-if="error"
      class="rounded-2xl border border-error/30 bg-error/5 p-5"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Не удалось загрузить журнал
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
    >
      <UTable
        :data="rows"
        :columns="columns"
        :loading="pending"
        empty="События не найдены"
        class="w-full"
      >
        <template #createdAt-cell="{ row }">
          <span class="whitespace-nowrap text-sm text-highlighted">
            {{ formatDateTime(row.original.createdAt) }}
          </span>
        </template>

        <template #action-cell="{ row }">
          <span
            class="inline-flex rounded-full border px-3 py-1 text-xs font-medium"
            :class="actionBadgeClass(row.original.action)"
          >
            {{ activityActionLabels[row.original.action] }}
          </span>
        </template>

        <template #entityType-cell="{ row }">
          <div class="min-w-[160px]">
            <p class="text-sm font-medium text-highlighted">
              {{ activityEntityLabels[row.original.entityType] }}
            </p>
            <NuxtLink
              v-if="activityHref(row.original)"
              :to="activityHref(row.original)!"
              :title="row.original.entityLabel"
              class="block max-w-[280px] truncate text-sm text-primary underline-offset-2 hover:underline"
            >
              {{ previewLabel(row.original.entityLabel) }}
            </NuxtLink>
            <p
              v-else
              :title="row.original.entityLabel"
              class="max-w-[280px] truncate text-sm text-muted"
            >
              {{ previewLabel(row.original.entityLabel) }}
            </p>
            <p
              v-if="row.original.expenseAmount != null"
              class="text-sm font-medium text-highlighted"
            >
              {{ formatPrice(row.original.expenseAmount) }} ₽
            </p>
          </div>
        </template>

        <template #summary-cell="{ row }">
          <p class="max-w-[420px] whitespace-pre-line text-sm text-highlighted">
            {{ row.original.summary }}
          </p>
        </template>

        <template #actorName-cell="{ row }">
          <span class="text-sm text-highlighted">
            {{ row.original.actorName || 'Не указан' }}
          </span>
        </template>
      </UTable>
    </div>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
      without-min-date
    />
  </section>
</template>
