<script lang="ts" setup>
import type {
  AdminExpenseFormState,
  AdminExpenseFormSubmitEvent
} from '../types/form'

import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref } from 'vue'
import { createError } from '#app'

import { ApiError } from '~/common/api/client'
import { fetchAdminExpenseForm } from '../api/expenses.api'
import { useCreateExpense } from '../composables/useCreateExpense'
import { useAdminExpenseFormStore } from '../stores/expense-form'
import { validateAdminExpenseForm } from '../validation/expense-form'

const props = withDefaults(defineProps<{
  inModal?: boolean
}>(), {
  inModal: false
})

const emit = defineEmits<{
  created: []
  cancel: []
}>()

const expenseFormStore = useAdminExpenseFormStore()
const createExpense = useCreateExpense()

const isLoading = ref(false)
const isInitialized = ref(false)
const submitError = ref('')

const {
  state,
  categories,
  rentalPoints
} = storeToRefs(expenseFormStore)

const isSubmitting = computed(() => createExpense.isLoading.value)
const categoryModeItems = [
  {
    label: 'Выбрать группу',
    value: 'existing'
  },
  {
    label: 'Новая группа',
    value: 'new'
  }
]
const categoryModeModel = computed({
  get: () => state.value.categoryMode,
  set: (value: string | number | null) => {
    expenseFormStore.setCategoryMode(value === 'new' ? 'new' : 'existing')
  }
})
const categoryOptions = computed(() => {
  return categories.value.map(category => ({
    label: category.name,
    value: category.id
  }))
})
const rentalPointOptions = computed(() => {
  return [
    {
      label: 'Без привязки к пункту',
      value: 'all'
    },
    ...rentalPoints.value.map(point => ({
      label: point.label,
      value: point.value
    }))
  ]
})
const rentalPointModel = computed({
  get: () => state.value.rentalPointId || 'all',
  set: (value: string | number | null) => {
    state.value.rentalPointId = typeof value === 'string' && value !== 'all' ? value : ''
  }
})

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''

  try {
    const response = await fetchAdminExpenseForm()

    expenseFormStore.initialize(response)
    isInitialized.value = true
  } catch (error) {
    if (error instanceof ApiError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.statusMessage
      })
    }

    throw error
  } finally {
    isLoading.value = false
  }
}

async function submit(event: AdminExpenseFormSubmitEvent<AdminExpenseFormState>) {
  submitError.value = ''

  try {
    const response = await createExpense.execute(expenseFormStore.buildCreatePayload())

    if (!response) {
      return
    }

    expenseFormStore.applyCreatedCategory({
      id: response.category.id,
      name: response.category.name
    })
    expenseFormStore.resetForm()
    emit('created')
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить расход'
  } finally {
    event.preventDefault()
  }
}

onBeforeUnmount(() => {
  expenseFormStore.clear()
})

await initializeForm()
</script>

<template>
  <section :class="props.inModal ? '' : 'space-y-4'">
    <div
      v-if="!props.inModal"
      class="space-y-2"
    >
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        Расходы
      </h2>
      <p class="text-sm text-muted">
        Создайте расход, выберите существующую группу или сразу заведите новую, а ниже отслеживайте записи по датам и категориям.
      </p>
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="h-[420px] animate-pulse rounded-2xl border border-default bg-elevated/40"
    />

    <UForm
      v-else-if="isInitialized"
      :state="state"
      :validate="validateAdminExpenseForm"
      :class="props.inModal
        ? 'space-y-6'
        : 'rounded-2xl border border-default bg-default p-5 shadow-sm sm:p-6'"
      @submit="submit"
    >
      <div class="grid gap-4 lg:grid-cols-2">
        <UFormField
          label="Название расхода"
          name="title"
          required
          class="lg:col-span-2"
        >
          <UInput
            v-model="state.title"
            placeholder="Например, закупка расходников"
            size="lg"
            class="w-full"
            autofocus
          />
        </UFormField>

        <UFormField
          label="Сумма"
          name="amount"
          required
        >
          <UInputNumber
            v-model="state.amount"
            :min="0"
            :step="100"
            orientation="vertical"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Дата расхода"
          name="expenseDate"
          required
        >
          <UInput
            v-model="state.expenseDate"
            type="date"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Пункт проката"
          name="rentalPointId"
        >
          <USelect
            v-model="rentalPointModel"
            :items="rentalPointOptions"
            value-key="value"
            label-key="label"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Группа расходов"
          description="Можно выбрать существующую группу или создать новую прямо в форме."
          class="lg:col-span-2"
        >
          <div class="space-y-4">
            <UTabs
              v-model="categoryModeModel"
              :items="categoryModeItems"
              value-key="value"
              :content="false"
              class="w-full md:w-fit"
            />

            <UFormField
              v-if="state.categoryMode === 'existing'"
              name="categoryId"
            >
              <USelect
                v-model="state.categoryId"
                :items="categoryOptions"
                value-key="value"
                label-key="label"
                placeholder="Выберите группу расходов"
                :disabled="!categoryOptions.length"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UFormField
              v-else
              name="newCategoryName"
            >
              <UInput
                v-model="state.newCategoryName"
                placeholder="Например, Логистика"
                size="lg"
                class="w-full"
              />
            </UFormField>
          </div>
        </UFormField>

        <UFormField
          label="Комментарий"
          name="comment"
          class="lg:col-span-2"
        >
          <UTextarea
            v-model="state.comment"
            :rows="4"
            autoresize
            placeholder="Необязательно"
            class="w-full"
          />
        </UFormField>
      </div>

      <div
        v-if="submitError"
        class="mt-4 rounded-2xl border border-error/30 bg-error/5 px-4 py-3 text-sm text-error"
      >
        {{ submitError }}
      </div>

      <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <UButton
          v-if="props.inModal"
          type="button"
          color="neutral"
          variant="outline"
          :disabled="isSubmitting"
          @click="emit('cancel')"
        >
          Отмена
        </UButton>

        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          :disabled="isSubmitting"
          @click="expenseFormStore.resetForm"
        >
          Очистить
        </UButton>

        <UButton
          type="submit"
          color="primary"
          :loading="isSubmitting"
        >
          Создать расход
        </UButton>
      </div>
    </UForm>
  </section>
</template>
