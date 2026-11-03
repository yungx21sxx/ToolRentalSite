<script lang="ts" setup>
import type {
  ScheduleEmployee,
  ScheduleShift
} from '#shared/types/admin/response/schedule.response'

import { computed, ref, watch } from 'vue'

import { ApiError } from '~/common/api/client'
import { editAdminShiftRequest, fetchAdminScheduleWeek } from '../api/schedule.api'
import {
  addDays,
  formatDateOnly,
  formatDayMonth,
  formatTime,
  formatWeekday,
  formatWeekTitle,
  moveIntervalToDate,
  parseDateOnly,
  startOfWeek
} from '../utils/schedule-time'
import AdminEmployeesManager from './AdminEmployeesManager.vue'
import AdminScheduleShiftForm from './AdminScheduleShiftForm.vue'

interface WeekDay {
  key: string
  date: Date
  weekday: string
  label: string
  isToday: boolean
  isWeekend: boolean
}

interface ShiftDraft {
  key: string
  employee: ScheduleEmployee
  date: string
  shift: ScheduleShift | null
}

const anchor = ref(startOfWeek(new Date()))
const rentalPointId = ref<string | null>(null)
const week = ref<Awaited<ReturnType<typeof fetchAdminScheduleWeek>> | null>(null)
const isLoading = ref(false)
const loadError = ref('')
const isEmployeesOpen = ref(false)
const shiftDraft = ref<ShiftDraft | null>(null)
const draggingShiftId = ref<string | null>(null)
const dropTargetKey = ref<string | null>(null)
let requestId = 0
let ignoreShiftClick = false

const gridStart = computed(() => {
  const loadedStart = week.value ? parseDateOnly(week.value.weekStart) : null
  return loadedStart ?? anchor.value
})
const weekDays = computed<WeekDay[]>(() => {
  const today = formatDateOnly(new Date())

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(gridStart.value, index)
    const key = formatDateOnly(date)

    return {
      key,
      date,
      weekday: formatWeekday(date),
      label: formatDayMonth(date),
      isToday: key === today,
      isWeekend: index >= 5
    }
  })
})
const weekTitle = computed(() => formatWeekTitle(gridStart.value))
const pointOptions = computed(() => {
  return [
    {
      label: 'Все точки',
      value: 'all'
    },
    ...(week.value?.rentalPoints ?? []).map(point => ({
      label: point.label,
      value: point.id
    }))
  ]
})
const pointModel = computed({
  get: () => rentalPointId.value ?? 'all',
  set: (value: string | number | null) => {
    rentalPointId.value = typeof value === 'string' && value !== 'all' ? value : null
  }
})
const shiftsByCell = computed(() => {
  const map = new Map<string, ScheduleShift[]>()
  const dayKeys = new Set(weekDays.value.map(day => day.key))
  const firstDay = weekDays.value[0]?.key

  for (const shift of week.value?.shifts ?? []) {
    const startKey = formatDateOnly(new Date(shift.startsAt))
    const column = dayKeys.has(startKey) ? startKey : firstDay

    if (!column) {
      continue
    }

    const key = `${shift.employeeId}:${column}`
    const list = map.get(key) ?? []
    list.push(shift)
    map.set(key, list)
  }

  return map
})
const shiftModalOpen = computed({
  get: () => Boolean(shiftDraft.value),
  set: (open: boolean) => {
    if (!open) {
      shiftDraft.value = null
    }
  }
})
const shiftModalTitle = computed(() => shiftDraft.value?.shift ? 'Смена' : 'Новая смена')
const shiftModalDescription = computed(() => {
  const draft = shiftDraft.value

  if (!draft) {
    return ''
  }

  const date = parseDateOnly(draft.date)

  return `${draft.employee.name}${date ? ` · ${formatDayMonth(date)}` : ''}`
})

function dayHeaderClass(day: WeekDay) {
  if (day.isToday) {
    return 'text-primary'
  }

  if (day.isWeekend) {
    return 'text-muted'
  }

  return 'text-highlighted'
}

function cellShifts(employeeId: string, dayKey: string) {
  return shiftsByCell.value.get(`${employeeId}:${dayKey}`) ?? []
}

function shiftTimeLabel(shift: ScheduleShift, dayKey: string) {
  const start = new Date(shift.startsAt)
  const end = new Date(shift.endsAt)
  const time = `${formatTime(start)}–${formatTime(end)}`
  const startKey = formatDateOnly(start)

  if (startKey === dayKey) {
    return time
  }

  return `${formatWeekday(start)} ${time}`
}

function moveWeek(days: number) {
  anchor.value = addDays(anchor.value, days)
}

function goToday() {
  anchor.value = startOfWeek(new Date())
}

function openCreate(employee: ScheduleEmployee, date: string) {
  if (!employee.isActive) {
    return
  }

  shiftDraft.value = {
    key: `create:${employee.id}:${date}`,
    employee,
    date,
    shift: null
  }
}

function openEdit(employee: ScheduleEmployee, shift: ScheduleShift) {
  if (ignoreShiftClick) {
    return
  }

  shiftDraft.value = {
    key: `edit:${shift.id}`,
    employee,
    date: formatDateOnly(new Date(shift.startsAt)),
    shift
  }
}

function onShiftDragStart(shift: ScheduleShift, event: DragEvent) {
  draggingShiftId.value = shift.id
  ignoreShiftClick = true
  event.dataTransfer?.setData('text/plain', shift.id)

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
  }
}

function onShiftDragEnd() {
  draggingShiftId.value = null
  dropTargetKey.value = null
  window.setTimeout(() => {
    ignoreShiftClick = false
  }, 0)
}

function onCellDragOver(employee: ScheduleEmployee, dayKey: string, event: DragEvent) {
  if (!draggingShiftId.value || !employee.isActive) {
    return
  }

  event.preventDefault()

  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }

  dropTargetKey.value = `${employee.id}:${dayKey}`
}

async function onCellDrop(employee: ScheduleEmployee, dayKey: string) {
  const shift = week.value?.shifts.find(item => item.id === draggingShiftId.value)
  dropTargetKey.value = null
  draggingShiftId.value = null

  if (!shift || !employee.isActive) {
    return
  }

  const startKey = formatDateOnly(new Date(shift.startsAt))
  const visibleKeys = new Set(weekDays.value.map(day => day.key))
  const currentKey = visibleKeys.has(startKey) ? startKey : weekDays.value[0]?.key

  if (shift.employeeId === employee.id && currentKey === dayKey) {
    return
  }

  const moved = moveIntervalToDate(shift.startsAt, shift.endsAt, dayKey)

  if (!moved) {
    return
  }

  try {
    const response = await editAdminShiftRequest({
      id: shift.id,
      employeeId: employee.id,
      rentalPointId: shift.rentalPointId,
      ...moved
    })

    if (response) {
      await loadWeek()
    }
  } catch {
    loadError.value = ''
  }
}

function handleEmployeesSaved() {
  isEmployeesOpen.value = false
  loadWeek()
}

async function loadWeek() {
  const currentRequest = ++requestId
  isLoading.value = true
  loadError.value = ''

  try {
    const response = await fetchAdminScheduleWeek(formatDateOnly(anchor.value), rentalPointId.value)

    if (currentRequest !== requestId) {
      return
    }

    week.value = response

    if (
      rentalPointId.value
      && !response.rentalPoints.some(point => point.id === rentalPointId.value)
    ) {
      rentalPointId.value = null
    }
  } catch (error) {
    if (currentRequest !== requestId) {
      return
    }

    loadError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить график.'
  } finally {
    if (currentRequest === requestId) {
      isLoading.value = false
    }
  }
}

function handleShiftSaved() {
  shiftDraft.value = null
  loadWeek()
}

watch([anchor, rentalPointId], () => {
  loadWeek()
}, {
  immediate: true
})
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          График
        </h2>
        <p class="text-sm text-muted">
          Смены сотрудников по пунктам проката. Нажмите на день, чтобы добавить смену, или на смену, чтобы изменить её.
        </p>
      </div>

      <UButton
        icon="i-lucide-users"
        color="neutral"
        variant="outline"
        class="justify-center rounded-2xl"
        @click="isEmployeesOpen = true"
      >
        Сотрудники
      </UButton>
    </div>

    <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div class="flex flex-wrap items-center gap-2">
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="outline"
          square
          aria-label="Предыдущая неделя"
          @click="moveWeek(-7)"
        />
        <UButton
          color="neutral"
          variant="outline"
          @click="goToday"
        >
          Сегодня
        </UButton>
        <UButton
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="outline"
          square
          aria-label="Следующая неделя"
          @click="moveWeek(7)"
        />
        <p class="min-w-40 text-sm font-medium text-highlighted">
          {{ weekTitle }}
        </p>
      </div>

      <USelect
        v-model="pointModel"
        :items="pointOptions"
        value-key="value"
        label-key="label"
        size="lg"
        class="w-full xl:max-w-sm"
        aria-label="Пункт проката"
      />
    </div>

    <div
      v-if="loadError"
      class="flex flex-col gap-3 rounded-3xl border border-error/30 bg-error/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-sm text-error">
        {{ loadError }}
      </p>
      <UButton
        color="neutral"
        variant="outline"
        @click="loadWeek"
      >
        Повторить
      </UButton>
    </div>

    <div
      v-if="isLoading && !week"
      class="h-96 animate-pulse rounded-3xl border border-default bg-elevated/40"
    />

    <div
      v-else-if="week && !week.employees.length"
      class="rounded-3xl border border-dashed border-default px-6 py-16 text-center"
    >
      <p class="text-base font-medium text-highlighted">
        Нет сотрудников для этой недели
      </p>
      <p class="mt-2 text-sm text-muted">
        Добавьте в график администратора или сотрудника и укажите пункт проката.
      </p>
      <UButton
        class="mt-5 rounded-2xl"
        icon="i-lucide-plus"
        @click="isEmployeesOpen = true"
      >
        Добавить сотрудника
      </UButton>
    </div>

    <div
      v-else-if="week"
      class="overflow-x-auto rounded-3xl border border-default bg-default"
      :class="isLoading ? 'opacity-60' : ''"
    >
      <table class="min-w-[960px] w-full border-collapse text-left">
        <thead>
          <tr class="border-b border-default">
            <th class="sticky left-0 z-10 bg-default px-3 py-3 text-xs font-medium uppercase tracking-wide text-muted">
              Сотрудник
            </th>
            <th
              v-for="day in weekDays"
              :key="day.key"
              class="min-w-36 px-2 py-3 text-xs font-medium uppercase tracking-wide"
              :class="dayHeaderClass(day)"
            >
              <span class="block">{{ day.weekday }}</span>
              <span class="mt-1 block text-sm normal-case tracking-normal">{{ day.label }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="employee in week.employees"
            :key="employee.id"
          >
            <th
              class="sticky left-0 z-10 border-b border-default bg-default px-3 py-3 text-left align-top"
              :class="employee.isActive ? '' : 'opacity-60'"
            >
              <span class="block max-w-44 truncate text-sm font-medium text-highlighted">
                {{ employee.name }}
              </span>
              <span class="mt-1 block max-w-44 truncate text-xs font-normal text-muted">
                {{ employee.phone }}
              </span>
              <span
                v-if="!employee.isActive"
                class="mt-1 block text-xs font-normal text-muted"
              >
                Неактивен
              </span>
            </th>
            <td
              v-for="day in weekDays"
              :key="day.key"
              class="relative h-28 border-b border-s border-default p-1 align-top"
              :class="[
                day.isToday ? 'bg-primary/5' : '',
                dropTargetKey === `${employee.id}:${day.key}` ? 'bg-primary/10 ring-2 ring-inset ring-primary' : ''
              ]"
              @dragover="onCellDragOver(employee, day.key, $event)"
              @dragleave="dropTargetKey = dropTargetKey === `${employee.id}:${day.key}` ? null : dropTargetKey"
              @drop.prevent="onCellDrop(employee, day.key)"
            >
              <button
                v-if="employee.isActive"
                type="button"
                class="absolute inset-0 hover:bg-elevated/70"
                :aria-label="`Добавить смену, ${employee.name}, ${day.label}`"
                @click="openCreate(employee, day.key)"
              />
              <div class="relative z-10 flex flex-col gap-1">
                <button
                  v-for="shift in cellShifts(employee.id, day.key)"
                  :key="shift.id"
                  type="button"
                  draggable="true"
                  class="cursor-grab rounded-xl bg-primary/10 px-2 py-1 text-left ring-1 ring-primary/20 hover:bg-primary/15 active:cursor-grabbing"
                  :class="draggingShiftId === shift.id ? 'opacity-50' : ''"
                  @dragstart="onShiftDragStart(shift, $event)"
                  @dragend="onShiftDragEnd"
                  @click="openEdit(employee, shift)"
                >
                  <span class="block text-xs font-medium text-primary">
                    {{ shiftTimeLabel(shift, day.key) }}
                  </span>
                  <span class="block truncate text-[11px] text-highlighted">
                    {{ shift.rentalPointLabel }}
                  </span>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <UModal
      v-model:open="isEmployeesOpen"
      title="Сотрудники"
      description="Выберите пользователя с ролью «Сотрудник» или «Администратор» и укажите пункты проката."
      :ui="{
        content: 'sm:max-w-4xl',
        body: 'p-5 sm:p-6'
      }"
    >
      <template #body>
        <AdminEmployeesManager
          v-if="isEmployeesOpen"
          @saved="handleEmployeesSaved"
        />
      </template>
    </UModal>

    <UModal
      v-model:open="shiftModalOpen"
      :title="shiftModalTitle"
      :description="shiftModalDescription"
      :ui="{
        content: 'sm:max-w-xl',
        body: 'p-5 sm:p-6'
      }"
    >
      <template #body>
        <AdminScheduleShiftForm
          v-if="shiftDraft && week"
          :key="shiftDraft.key"
          :employee-id="shiftDraft.employee.id"
          :date="shiftDraft.date"
          :rental-points="week.rentalPoints"
          :allowed-point-ids="shiftDraft.employee.rentalPointIds"
          :default-rental-point-id="rentalPointId"
          :shift="shiftDraft.shift"
          @saved="handleShiftSaved"
          @cancel="shiftDraft = null"
        />
      </template>
    </UModal>
  </section>
</template>
