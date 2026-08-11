<script lang="ts" setup>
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

async function submit(event: FormSubmitEvent<LoginFormState>) {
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
    :state="state"
    :validate="validate"
    class="mt-6 space-y-4"
    @submit="submit"
  >
    <p class="text-sm text-muted">
      Введите свою электронную почту, затем мы отправим на нее код подтверждения.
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
  </UForm>
</template>
