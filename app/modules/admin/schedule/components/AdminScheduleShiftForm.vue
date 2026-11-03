<script lang="ts" setup>
import type { ScheduleRentalPoint, ScheduleShift } from '#shared/types/admin/response/schedule.response'

import { computed, reactive, ref } from 'vue'

import { ApiError } from '~/common/api/client'
import {
  createAdminShiftRequest,
  deleteAdminShiftRequest,
  editAdminShiftRequest
} from '../api/schedule.api'
import {
  combineDateAndTime,
  formatDayMonth,
  formatTime,
  parseDateOnly,
  timeToMinutes
} from '../utils/schedule-time'

interface FormError {
  name: 'rentalPointId' | 'startTime' | 'endTime'
  message: string
}

interface ShiftFormState {
  rentalPointId: string
  startTime: string
  endTime: string
}

const props = defineProps<{
  employeeId: string
  date: string
  rentalPoints: ScheduleRentalPoint[]
  allowedPointIds: string[]
  defaultRentalPointId: string | null
  shift: ScheduleShift | null
}>()

const emit = defineEmits<{
  saved: []
  cancel: []
}>()

const pointOptions = computed(() => {
  const allowed = new Set(props.allowedPointIds)

  return props.rentalPoints
    .filter(point => allowed.has(point.id))
    .map(point => ({
      label: point.label,
      value: point.id
    }))
})

function initialPointId() {
  const options = pointOptions.value
  const preferred = props.shift?.rentalPointId ?? props.defaultRentalPointId

  if (preferred && options.some(option => option.value === preferred)) {
    return preferred
  }

  return options[0]?.value ?? ''
}

function initialTimes() {
  if (!props.shift) {
    return {
      startTime: '09:00',
      endTime: '18:00'
    }
  }

  return {
    startTime: formatTime(new Date(props.shift.startsAt)),
    endTime: formatTime(new Date(props.shift.endsAt))
  }
}

const state = reactive<ShiftFormState>({
  rentalPointId: initialPointId(),
  ...initialTimes()
})
const isSubmitting = ref(false)
const isDeleting = ref(false)
const confirmDelete = ref(false)
const submitError = ref('')

const dateLabel = computed(() => {
  const date = parseDateOnly(props.date)
  return date ? formatDayMonth(date) : props.date
})
const endsNextDay = computed(() => {
  const start = timeToMinutes(state.startTime)
  const end = timeToMinutes(state.endTime)

  return start != null && end != null && end <= start
})

function validate(formState: ShiftFormState): FormError[] {
  const errors: FormError[] = []

  if (!formState.rentalPointId) {
    errors.push({
      name: 'rentalPointId',
      message: 'Выберите пункт проката'
    })
  }

  if (timeToMinutes(formState.startTime) == null) {
    errors.push({
      name: 'startTime',
      message: 'Укажите начало смены'
    })
  }

  if (timeToMinutes(formState.endTime) == null) {
    errors.push({
      name: 'endTime',
      message: 'Укажите конец смены'
    })
  }

  return errors
}

function readError(error: unknown) {
  if (error instanceof ApiError) {
    return error.statusMessage
  }

  return 'Не удалось сохранить смену.'
}

async function submit() {
  submitError.value = ''

  const startsAt = combineDateAndTime(props.date, state.startTime)
  const endsAt = combineDateAndTime(props.date, state.endTime, endsNextDay.value)

  if (!startsAt || !endsAt) {
    submitError.value = 'Укажите время смены.'
    return
  }

  const payload = {
    employeeId: props.employeeId,
    rentalPointId: state.rentalPointId,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString()
  }

  isSubmitting.value = true

  try {
    const response = props.shift
      ? await editAdminShiftRequest({
          id: props.shift.id,
          ...payload
        })
      : await createAdminShiftRequest(payload)

    if (response) {
      emit('saved')
    }
  } catch (error) {
    submitError.value = readError(error)
  } finally {
    isSubmitting.value = false
  }
}

async function removeShift() {
  if (!props.shift) {
    return
  }

  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }

  submitError.value = ''
  isDeleting.value = true

  try {
    const response = await deleteAdminShiftRequest(props.shift.id)

    if (response) {
      emit('saved')
    }
  } catch (error) {
    submitError.value = readError(error)
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <UForm
    :state="state"
    :validate="validate"
    class="space-y-5"
    @submit="submit"
  >
    <p class="text-sm text-muted">
      {{ dateLabel }}. Если конец не позже начала, смена заканчивается на следующий день.
    </p>

    <UFormField
      label="Пункт проката"
      name="rentalPointId"
      required
    >
      <USelect
        v-model="state.rentalPointId"
        :items="pointOptions"
        value-key="value"
        label-key="label"
        placeholder="Выберите пункт"
        :disabled="!pointOptions.length"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField
        label="Начало"
        name="startTime"
        required
      >
        <UInput
          v-model="state.startTime"
          type="time"
          size="lg"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Конец"
        name="endTime"
        required
      >
        <UInput
          v-model="state.endTime"
          type="time"
          size="lg"
          class="w-full"
        />
      </UFormField>
    </div>

    <p
      v-if="endsNextDay"
      class="text-sm text-muted"
    >
      Окончание на следующий день.
    </p>

    <p
      v-if="!pointOptions.length"
      class="text-sm text-error"
    >
      У сотрудника нет пунктов проката, на которые можно поставить смену.
    </p>

    <div
      v-if="submitError"
      class="rounded-2xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error"
    >
      {{ submitError }}
    </div>

    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex gap-2">
        <UButton
          v-if="shift"
          type="button"
          color="error"
          variant="soft"
          :loading="isDeleting"
          :disabled="isSubmitting"
          @click="removeShift"
        >
          {{ confirmDelete ? 'Подтвердить удаление' : 'Удалить' }}
        </UButton>
        <UButton
          v-if="shift && confirmDelete"
          type="button"
          color="neutral"
          variant="ghost"
          :disabled="isDeleting"
          @click="confirmDelete = false"
        >
          Не удалять
        </UButton>
      </div>

      <div class="flex gap-2 sm:justify-end">
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          :disabled="isSubmitting || isDeleting"
          @click="emit('cancel')"
        >
          Отмена
        </UButton>
        <UButton
          type="submit"
          :loading="isSubmitting"
          :disabled="isDeleting || !pointOptions.length"
        >
          Сохранить
        </UButton>
      </div>
    </div>
  </UForm>
</template>
