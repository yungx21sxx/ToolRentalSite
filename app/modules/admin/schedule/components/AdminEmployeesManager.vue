<script lang="ts" setup>
import type {
  ScheduleEmployee,
  ScheduleRentalPoint,
  ScheduleStaffCandidate
} from '#shared/types/admin/response/schedule.response'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

import { computed, onMounted, reactive, ref } from 'vue'

import { ApiError } from '~/common/api/client'
import {
  createAdminEmployeeRequest,
  editAdminEmployeeRequest,
  fetchAdminScheduleEmployees
} from '../api/schedule.api'

interface FormError {
  name: 'userId' | 'rentalPointIds'
  message: string
}

interface EmployeeFormState {
  userId: string
  isActive: boolean
  rentalPointIds: string[]
}

const emit = defineEmits<{
  saved: []
}>()

const roleLabels: Record<UserRoles, string> = {
  Admin: 'Администратор',
  Employee: 'Сотрудник',
  User: 'Пользователь'
}

const employees = ref<ScheduleEmployee[]>([])
const candidates = ref<ScheduleStaffCandidate[]>([])
const rentalPoints = ref<ScheduleRentalPoint[]>([])
const selectedId = ref<string | null>(null)
const isLoading = ref(false)
const isSubmitting = ref(false)
const loadError = ref('')
const submitError = ref('')

const state = reactive<EmployeeFormState>({
  userId: '',
  isActive: true,
  rentalPointIds: []
})

const isEditing = computed(() => Boolean(selectedId.value))
const selectedEmployee = computed(() => {
  return employees.value.find(employee => employee.id === selectedId.value) ?? null
})
const candidateOptions = computed(() => {
  return candidates.value.map(candidate => ({
    label: `${candidate.name} · ${roleLabels[candidate.role]}`,
    value: candidate.id
  }))
})

function resetForm() {
  selectedId.value = null
  state.userId = candidates.value[0]?.id ?? ''
  state.isActive = true
  state.rentalPointIds = []
  submitError.value = ''
}

function fillForm(employee: ScheduleEmployee) {
  selectedId.value = employee.id
  state.userId = employee.userId
  state.isActive = employee.isActive
  state.rentalPointIds = [...employee.rentalPointIds]
  submitError.value = ''
}

function isPointSelected(id: string) {
  return state.rentalPointIds.includes(id)
}

function togglePoint(id: string) {
  if (isPointSelected(id)) {
    state.rentalPointIds = state.rentalPointIds.filter(pointId => pointId !== id)
    return
  }

  state.rentalPointIds = [...state.rentalPointIds, id]
}

function validate(formState: EmployeeFormState): FormError[] {
  const errors: FormError[] = []

  if (!isEditing.value && !formState.userId) {
    errors.push({
      name: 'userId',
      message: 'Выберите пользователя'
    })
  }

  if (!formState.rentalPointIds.length) {
    errors.push({
      name: 'rentalPointIds',
      message: 'Выберите хотя бы один пункт проката'
    })
  }

  return errors
}

async function loadEmployees(selectId?: string) {
  isLoading.value = true
  loadError.value = ''

  try {
    const response = await fetchAdminScheduleEmployees()
    employees.value = response.employees
    candidates.value = response.candidates
    rentalPoints.value = response.rentalPoints

    if (selectId) {
      const employee = response.employees.find(item => item.id === selectId)

      if (employee) {
        fillForm(employee)
        return
      }
    }

    if (!selectedId.value) {
      state.userId = response.candidates[0]?.id ?? ''
    }
  } catch (error) {
    loadError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить сотрудников.'
  } finally {
    isLoading.value = false
  }
}

async function submit() {
  submitError.value = ''
  isSubmitting.value = true

  const payload = {
    isActive: state.isActive,
    rentalPointIds: [...state.rentalPointIds]
  }

  try {
    const response = selectedId.value
      ? await editAdminEmployeeRequest({
          id: selectedId.value,
          ...payload
        })
      : await createAdminEmployeeRequest({
          userId: state.userId,
          ...payload
        })

    if (!response) {
      return
    }

    emit('saved')
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить сотрудника.'
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  loadEmployees()
})
</script>

<template>
  <div
    v-if="isLoading && !employees.length && !rentalPoints.length"
    class="h-80 animate-pulse rounded-2xl bg-elevated/40"
  />

  <div
    v-else
    class="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]"
  >
    <div class="space-y-3">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        icon="i-lucide-plus"
        block
        class="justify-center rounded-2xl"
        @click="resetForm"
      >
        Добавить в график
      </UButton>

      <p
        v-if="loadError"
        class="text-sm text-error"
      >
        {{ loadError }}
      </p>

      <p
        v-else-if="!employees.length"
        class="text-sm text-muted"
      >
        В графике пока никого нет.
      </p>

      <div
        v-else
        class="max-h-96 space-y-2 overflow-auto"
      >
        <button
          v-for="employee in employees"
          :key="employee.id"
          type="button"
          class="w-full rounded-2xl border px-3 py-2 text-left"
          :class="selectedId === employee.id
            ? 'border-primary bg-primary/5'
            : 'border-default hover:bg-elevated/60'"
          @click="fillForm(employee)"
        >
          <span class="block truncate text-sm font-medium text-highlighted">
            {{ employee.name }}
          </span>
          <span class="block truncate text-xs text-muted">
            {{ roleLabels[employee.role] }} · {{ employee.phone }}
          </span>
          <span
            v-if="!employee.isActive"
            class="mt-1 block text-xs text-muted"
          >
            Неактивен
          </span>
        </button>
      </div>
    </div>

    <UForm
      :state="state"
      :validate="validate"
      class="space-y-4"
      @submit="submit"
    >
      <h3 class="text-lg font-semibold text-highlighted">
        {{ isEditing ? 'Редактирование' : 'Добавить в график' }}
      </h3>

      <UFormField
        v-if="!isEditing"
        label="Пользователь"
        name="userId"
        description="Администраторы и сотрудники, которых ещё нет в графике."
        required
      >
        <USelect
          v-model="state.userId"
          :items="candidateOptions"
          value-key="value"
          label-key="label"
          placeholder="Выберите пользователя"
          :disabled="!candidateOptions.length"
          size="md"
          class="w-full"
        />
      </UFormField>

      <div
        v-else-if="selectedEmployee"
        class="rounded-2xl border border-default px-3 py-2"
      >
        <p class="text-sm font-medium text-highlighted">
          {{ selectedEmployee.name }}
        </p>
        <p class="text-xs text-muted">
          {{ roleLabels[selectedEmployee.role] }} · {{ selectedEmployee.phone }}
        </p>
      </div>

      <p
        v-if="!isEditing && !candidateOptions.length"
        class="text-sm text-muted"
      >
        Нет пользователей с ролью «Сотрудник» или «Администратор», которых можно добавить.
      </p>

      <UFormField
        label="Пункты проката"
        name="rentalPointIds"
        required
      >
        <div
          v-if="rentalPoints.length"
          class="space-y-2"
        >
          <div
            v-for="point in rentalPoints"
            :key="point.id"
            role="button"
            tabindex="0"
            class="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-default px-3 py-2 text-left"
            @click="togglePoint(point.id)"
            @keydown.enter.prevent="togglePoint(point.id)"
            @keydown.space.prevent="togglePoint(point.id)"
          >
            <UCheckbox
              :model-value="isPointSelected(point.id)"
              :aria-label="point.label"
              class="pointer-events-none"
            />
            <span class="text-sm text-highlighted">
              {{ point.label }}
            </span>
          </div>
        </div>
        <p
          v-else
          class="text-sm text-muted"
        >
          Пункты проката ещё не заведены.
        </p>
      </UFormField>

      <div class="flex items-center justify-between gap-3 rounded-2xl border border-default px-3 py-2">
        <span class="text-sm text-highlighted">
          Активен
        </span>
        <USwitch v-model="state.isActive" />
      </div>

      <div
        v-if="submitError"
        class="rounded-2xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error"
      >
        {{ submitError }}
      </div>

      <div class="flex justify-end">
        <UButton
          type="submit"
          :loading="isSubmitting"
          :disabled="!rentalPoints.length || (!isEditing && !candidateOptions.length)"
        >
          Сохранить
        </UButton>
      </div>
    </UForm>
  </div>
</template>
