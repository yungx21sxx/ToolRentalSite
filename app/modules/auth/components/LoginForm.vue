<script lang="ts" setup>
import type { Form } from '@nuxt/ui'

import { reactive, ref } from 'vue'
import { ApiError } from '~/common/api/client'
import { AuthAPI } from '~/common/auth/auth.api'

interface FormError {
  name?: string
  message: string
}

type FormSubmitEvent<T> = SubmitEvent & {
  data: T
}

const emit = defineEmits<{
  onSuccess: [email: string]
}>()

interface LoginFormState {
  email: string
}

const state = reactive<LoginFormState>({
  email: ''
})

const form = ref<Form<LoginFormState> | null>(null)
const isLoading = ref(false)
const serverError = ref('')

function validate(formState: LoginFormState): FormError[] {
  const errors: FormError[] = []
  const email = formState.email.trim()

  if (!email) {
    errors.push({
      name: 'email',
      message: 'Почта обязательна для заполнения'
    })
  }

  if (email && !/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
    errors.push({
      name: 'email',
      message: 'Некорректный формат почты'
    })
  }

  return errors
}

function confirmExistingCode() {
  if (isLoading.value) {
    return
  }

  serverError.value = ''
  const errors = validate(state)
  form.value?.setErrors(errors)

  if (errors.length) {
    return
  }

  emit('onSuccess', state.email.toLowerCase().trim())
}

async function submit(event: FormSubmitEvent<LoginFormState>) {
  if (isLoading.value) {
    return
  }

  isLoading.value = true
  serverError.value = ''

  try {
    const response = (await AuthAPI.login({
      email: event.data.email.toLowerCase().trim()
    })) as { email?: string | null }

    emit('onSuccess', response.email ?? event.data.email.toLowerCase().trim())
  } catch (error: unknown) {
    serverError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Произошла ошибка при входе в аккаунт'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <UForm
    ref="form"
    :state="state"
    :validate="validate"
    class="mt-6 space-y-4"
    @submit="submit"
  >
    <p class="text-sm text-muted">
      Введите электронную почту, чтобы получить код или использовать уже отправленный.
    </p>

    <UFormField
      label="Почта"
      name="email"
      required
    >
      <UInput
        v-model="state.email"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        size="xl"
        class="w-full"
      />
    </UFormField>

    <UAlert
      v-if="serverError"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="serverError"
    />

    <UButton
      type="submit"
      color="primary"
      size="xl"
      block
      :loading="isLoading"
      class="justify-center rounded-2xl"
    >
      Получить код
    </UButton>

    <UButton
      type="button"
      color="neutral"
      variant="outline"
      size="xl"
      block
      icon="i-lucide-key-round"
      :disabled="isLoading"
      class="justify-center rounded-2xl"
      @click="confirmExistingCode"
    >
      Уже есть код
    </UButton>
  </UForm>
</template>
