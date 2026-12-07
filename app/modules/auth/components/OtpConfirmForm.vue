<script lang="ts" setup>
import type { AuthUserResponse } from '#shared/types/client/response/auth-user.response'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ApiError, apiFetch } from '~/common/api/client'
import { AuthAPI } from '~/common/auth/auth.api'
import useAuthStep from '~/modules/auth/composables/useAuthStep'

const emit = defineEmits<{
  onSuccess: [user: AuthUserResponse]
}>()

interface FormError {
  name?: string
  message: string
}

type FormSubmitEvent<T> = SubmitEvent & {
  data: T
}

interface OtpFormState {
  code: string
}

function maskEmail(email: string) {
  const [localPart, domain] = email.split('@')
  if (!localPart || !domain) {
    return email
  }

  const maskedLocalPart = localPart.length > 2 ? `${localPart.substring(0, 2)}...` : localPart
  return `${maskedLocalPart}@${domain}`
}

const { authStep, updateAuthStep } = useAuthStep()
const currentEmail = computed(() => authStep.value.email ?? '')
const state = reactive<OtpFormState>({
  code: ''
})
const remainingTime = ref(60)
const isLoading = ref(false)
const isResending = ref(false)
const serverError = ref('')
let resendInterval: ReturnType<typeof setInterval> | null = null

const isResendDisabled = computed(() => {
  return remainingTime.value > 0 || isResending.value || isLoading.value
})

const otpModel = computed({
  get() {
    return state.code.split('').map(digit => Number(digit))
  },
  set(value: Array<string | number>) {
    state.code = value
      .map(item => String(item ?? ''))
      .join('')
      .replace(/\D/g, '')
      .slice(0, 6)
  }
})

function stepBack() {
  updateAuthStep({
    step: 'AUTH-PENDING',
    authType: authStep.value.authType,
    email: authStep.value.email
  })
}

function startResendTimer() {
  stopResendTimer()
  remainingTime.value = 60

  resendInterval = setInterval(() => {
    if (remainingTime.value > 0) {
      remainingTime.value--
    } else {
      stopResendTimer()
    }
  }, 1000)
}

function stopResendTimer() {
  if (!resendInterval) {
    return
  }

  clearInterval(resendInterval)
  resendInterval = null
}

async function sendNewCode() {
  if (isResendDisabled.value) {
    return
  }

  serverError.value = ''
  isResending.value = true

  try {
    if (!currentEmail.value) {
      serverError.value = 'Не удалось определить email для повторной отправки кода'
      return
    }

    await apiFetch('/api/auth/send-verification-code', {
      method: 'POST',
      body: {
        email: currentEmail.value
      }
    })

    startResendTimer()
  } catch (error: unknown) {
    serverError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Произошла ошибка при повторной отправке кода'
  } finally {
    isResending.value = false
  }
}

function validate(formState: OtpFormState): FormError[] {
  const errors: FormError[] = []

  if (!formState.code) {
    errors.push({
      name: 'code',
      message: 'Код обязателен для заполнения'
    })
  }

  if (formState.code && !/^\d{6}$/.test(formState.code)) {
    errors.push({
      name: 'code',
      message: 'Код должен содержать 6 цифр'
    })
  }

  return errors
}

async function submit(event: FormSubmitEvent<OtpFormState>) {
  if (isLoading.value || isResending.value) {
    return
  }

  isLoading.value = true
  serverError.value = ''

  try {
    if (!currentEmail.value) {
      serverError.value = 'Не удалось определить email для подтверждения'
      return
    }

    const user = await AuthAPI.verifyAuth(authStep.value.authType, {
      email: currentEmail.value,
      code: event.data.code
    })
    emit('onSuccess', user)
  } catch (error: unknown) {
    serverError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Произошла ошибка при подтверждении кода'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  startResendTimer()
})

onBeforeUnmount(() => {
  stopResendTimer()
})
</script>

<template>
  <UForm
    :state="state"
    :validate="validate"
    class="space-y-5"
    @submit="submit"
  >
    <h2 class="text-2xl font-semibold text-highlighted">
      Подтвердите ваш код
    </h2>

    <p class="text-sm leading-6 text-muted">
      Мы отправили код подтверждения на адрес
      <span class="font-medium text-primary">{{ maskEmail(currentEmail) }}</span>. Пожалуйста, проверьте
      вашу почту и введите код ниже.
    </p>

    <UAlert
      color="neutral"
      variant="soft"
      icon="i-lucide-mail-warning"
      description="Если письма нет во входящих, проверьте папку «Спам» или «Промоакции»."
    />

    <UFormField
      label="Код подтверждения"
      name="code"
      required
    >
      <UPinInput
        v-model="otpModel"
        :length="6"
        type="number"
        otp
        autofocus
        size="md"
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
      size="md"
      :loading="isLoading"
      :disabled="isResending"
      class="w-full justify-center rounded-2xl sm:w-auto"
    >
      Подтвердить
    </UButton>

    <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted" aria-live="polite">
      <span>Не получили код?</span>
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-2 rounded-sm font-medium text-primary outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-default disabled:text-muted disabled:hover:opacity-100"
        :disabled="isResendDisabled"
        :aria-busy="isResending"
        @click="sendNewCode"
      >
        <UIcon
          v-if="isResending"
          name="i-lucide-loader-circle"
          class="size-4 animate-spin"
          aria-hidden="true"
        />
        <span v-if="isResending">Отправляем код…</span>
        <span v-else-if="remainingTime > 0">Повторно отправить через {{ remainingTime }}с</span>
        <span v-else>Отправить новый</span>
      </button>
    </div>

    <div class="text-sm text-muted">
      Изменить почту?
      <button
        type="button"
        class="ml-1 font-medium text-primary transition hover:opacity-80"
        @click="stepBack"
      >
        Вернуться назад
      </button>
    </div>
  </UForm>
</template>
