<script lang="ts" setup>
import type {
  AdminUserFormState,
  AdminUserFormSubmitEvent
} from '../types/form'

import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { createError, navigateTo } from '#app'

import { ApiError } from '~/common/api/client'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'
import { fetchAdminUserForm } from '../api/user-crud.api'
import { useCreateUser } from '../composables/useCreateUser'
import { useUpdateUser } from '../composables/useUpdateUser'
import {
  adminUserClientTypeOptions,
  adminUserRoleOptions,
  adminUserSourceOptions
} from '../constants/user-form'
import { useAdminUserFormStore } from '../stores/user-form'
import { validateAdminUserForm } from '../validation/user-form'

const props = defineProps<{
  mode: 'create' | 'edit'
  userId?: string
}>()

if (props.mode === 'edit' && !props.userId) {
  throw createError({
    statusCode: 400,
    statusMessage: 'Не указан идентификатор пользователя для редактирования.'
  })
}

const userFormStore = useAdminUserFormStore()
const createUser = useCreateUser()
const updateUser = useUpdateUser()

const isLoading = ref(false)
const isInitialized = ref(false)
const submitError = ref('')

const { state } = storeToRefs(userFormStore)

const isEditMode = computed(() => props.mode === 'edit')
const isSubmitting = computed(() => createUser.isLoading.value || updateUser.isLoading.value)
const pageTitle = computed(() => {
  return isEditMode.value ? 'Редактирование пользователя' : 'Создание пользователя'
})
const pageDescription = computed(() => {
  return isEditMode.value
    ? 'Обновите персональные и контактные данные пользователя.'
    : 'Заполните карточку пользователя. Поле temporary не редактируется и при создании будет автоматически установлено в true.'
})
const submitLabel = computed(() => {
  return isEditMode.value ? 'Сохранить изменения' : 'Создать пользователя'
})

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''

  try {
    userFormStore.clear()

    const response = await fetchAdminUserForm(
      isEditMode.value ? props.userId : undefined
    )

    userFormStore.initialize(response)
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

async function submit(event: AdminUserFormSubmitEvent<AdminUserFormState>) {
  submitError.value = ''

  try {
    if (isEditMode.value && props.userId) {
      const payload = userFormStore.buildUpdatePayload(props.userId)

      await updateUser.execute(payload)
      return
    }

    const payload = userFormStore.buildCreatePayload()
    const response = await createUser.execute(payload)

    if (response?.id) {
      await navigateTo(`/admin/users/${response.id}`)
    }
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить пользователя'
  } finally {
    event.preventDefault()
  }
}

watch(
  () => [props.mode, props.userId] as const,
  async ([nextMode, nextUserId], [prevMode, prevUserId]) => {
    if (nextMode === prevMode && nextUserId === prevUserId) {
      return
    }

    await initializeForm()
  }
)

onBeforeUnmount(() => {
  userFormStore.clear()
})

await initializeForm()
</script>

<template>
  <UForm
    :state="state"
    :validate="validateAdminUserForm"
    class="space-y-6"
    @submit="submit"
  >
    <div class="space-y-2">
      <UButton to="/admin/users" icon="i-lucide-arrow-left" variant="ghost">
        Назад
      </UButton>
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ pageTitle }}
      </h2>
      <p class="text-sm text-muted">
        {{ pageDescription }}
      </p>
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="space-y-4"
    >
      <div class="h-28 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-[520px] animate-pulse rounded-3xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-4 lg:grid-cols-2">
          <UFormField
            label="Роль"
            name="role"
          >
            <USelect
              v-model="state.role"
              :items="adminUserRoleOptions"
              value-key="value"
              label-key="label"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Источник"
            name="source"
          >
            <USelect
              v-model="state.source"
              :items="adminUserSourceOptions"
              value-key="value"
              label-key="label"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Имя"
            name="name"
            required
          >
            <UInput
              v-model="state.name"
              placeholder="Иван"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Фамилия"
            name="surname"
          >
            <UInput
              v-model="state.surname"
              placeholder="Иванов"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Отчество"
            name="patronymic"
          >
            <UInput
              v-model="state.patronymic"
              placeholder="Иванович"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Почта"
            name="email"
          >
            <UInput
              v-model="state.email"
              type="email"
              placeholder="user@example.com"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <PhoneInput
            v-model="state.phone"
            name="phone"
            label="Телефон"
            required
            size="lg"
            autocomplete="tel"
          />

          <UFormField
            label="Тип клиента"
            name="clientType"
          >
            <USelect
              v-model="state.clientType"
              :items="adminUserClientTypeOptions"
              value-key="value"
              label-key="label"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Адрес"
            name="address"
            class="lg:col-span-2"
          >
            <UTextarea
              v-model="state.address"
              :rows="3"
              autoresize
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Комментарий"
            name="comment"
            class="lg:col-span-2"
          >
            <UTextarea
              v-model="state.comment"
              :rows="3"
              autoresize
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="mb-4 space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Паспортные данные
          </h3>
          <p class="text-sm text-muted">
            Этот блок заполняется редко, поэтому вынесен отдельно и остаётся полностью необязательным.
          </p>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <UFormField
            label="Дата рождения"
            name="birthday"
          >
            <UInput
              v-model="state.birthday"
              type="date"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Дата выдачи паспорта"
            name="passportIssuedAt"
          >
            <UInput
              v-model="state.passportIssuedAt"
              type="date"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Серия паспорта"
            name="passportSeries"
          >
            <UInput
              v-model="state.passportSeries"
              placeholder="4510"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Номер паспорта"
            name="passportNumber"
          >
            <UInput
              v-model="state.passportNumber"
              placeholder="123456"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Код подразделения"
            name="passportDepartmentCode"
          >
            <UInput
              v-model="state.passportDepartmentCode"
              placeholder="770-001"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Место рождения"
            name="birthPlace"
          >
            <UInput
              v-model="state.birthPlace"
              class="w-full"
              size="lg"
            />
          </UFormField>

          <UFormField
            label="Кем выдан паспорт"
            name="passportIssuedBy"
            class="lg:col-span-2"
          >
            <UTextarea
              v-model="state.passportIssuedBy"
              :rows="3"
              autoresize
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <UAlert
        v-if="submitError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="submitError"
      />

      <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <UButton
          to="/admin/users"
          color="neutral"
          variant="outline"
          class="justify-center rounded-2xl"
        >
          Отмена
        </UButton>

        <UButton
          type="submit"
          :loading="isSubmitting"
          class="justify-center rounded-2xl"
        >
          {{ submitLabel }}
        </UButton>
      </div>
    </template>
  </UForm>
</template>
