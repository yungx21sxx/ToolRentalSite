<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { ApiError } from '~/common/api/client'
import { AuthAPI } from '~/common/auth/auth.api'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'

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

interface RegistrationFormState {
  email: string
  name: string
  surname: string
  phone: string
}

const state = reactive<RegistrationFormState>({
  email: '',
  name: '',
  surname: '',
  phone: ''
})

const isLoading = ref(false)
const serverError = ref('')

function validate(formState: RegistrationFormState): FormError[] {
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

  if (!formState.name.trim()) {
    errors.push({
      name: 'name',
      message: 'Имя обязательно для заполнения'
    })
  }

  if (!formState.surname.trim()) {
    errors.push({
      name: 'surname',
      message: 'Фамилия обязательна для заполнения'
    })
  }

  if (!formState.phone.trim()) {
    errors.push({
      name: 'phone',
      message: 'Номер телефона обязателен для заполнения'
    })
  }

  return errors
}

async function submit(event: FormSubmitEvent<RegistrationFormState>) {
  isLoading.value = true
  serverError.value = ''

  try {
    const response = (await AuthAPI.registration({
      email: event.data.email.toLowerCase().trim(),
      name: event.data.name.trim(),
      surname: event.data.surname.trim(),
      phone: event.data.phone.trim()
    })) as { email?: string | null }

    emit('onSuccess', response.email ?? event.data.email.toLowerCase().trim())
  } catch (error: unknown) {
    serverError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Произошла ошибка при регистрации'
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

    <UFormField
      label="Имя"
      name="name"
      required
    >
      <UInput
        v-model="state.name"
        autocomplete="given-name"
        placeholder="Иван"
        size="xl"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Фамилия"
      name="surname"
      required
    >
      <UInput
        v-model="state.surname"
        autocomplete="family-name"
        placeholder="Иванов"
        size="xl"
        class="w-full"
      />
    </UFormField>

    <PhoneInput
      v-model="state.phone"
      name="phone"
      label="Номер телефона"
      size="xl"
      autocomplete="tel"
      required
    />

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
      Зарегистрироваться
    </UButton>
  </UForm>
</template>
