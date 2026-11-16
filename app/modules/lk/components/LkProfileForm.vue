<script lang="ts" setup>
import type { ProfileEmailVerification, ProfileUpdateResponse } from '#shared/types/client/response/auth-user.response'

import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useAuth } from '~/common/auth/useAuth'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'

interface FormError {
  name?: string
  message: string
}

interface ProfileFormState {
  name: string
  surname: string
  patronymic: string
  phone: string
  email: string
}

const auth = useAuth()
const notifications = useNotificationStore()
const state = reactive<ProfileFormState>({
  name: '',
  surname: '',
  patronymic: '',
  phone: '',
  email: ''
})
const profileReady = ref(false)
const isSaving = ref(false)
const isConfirming = ref(false)
const isResending = ref(false)
const serverError = ref('')
const code = ref('')
const emailVerification = ref<ProfileEmailVerification | null>(null)
const remainingTime = ref(0)
let resendInterval: ReturnType<typeof setInterval> | null = null

const isResendDisabled = computed(() => remainingTime.value > 0 || isResending.value || isConfirming.value)

const otpModel = computed({
  get() {
    return Array.from({ length: 6 }, (_, index) => {
      const digit = code.value[index]

      return digit ? Number(digit) : undefined
    })
  },
  set(value: Array<string | number>) {
    code.value = value
      .map(item => String(item ?? ''))
      .join('')
      .replace(/\D/g, '')
      .slice(0, 6)
  }
})

watch(
  () => auth.user,
  (user) => {
    if (!user || profileReady.value) {
      return
    }

    state.name = user.name
    state.surname = user.surname ?? ''
    state.patronymic = user.patronymic ?? ''
    state.phone = user.phone
    state.email = user.email ?? ''
    profileReady.value = true
  },
  { immediate: true }
)

function maskEmail(email: string) {
  const [localPart, domain] = email.split('@')

  if (!localPart || !domain) {
    return email
  }

  const maskedLocalPart = localPart.length > 2 ? `${localPart.slice(0, 2)}...` : localPart

  return `${maskedLocalPart}@${domain}`
}

function readError(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.statusMessage : fallback
}

function validate(formState: ProfileFormState): FormError[] {
  const errors: FormError[] = []
  const email = formState.email.trim()

  if (!formState.name.trim()) {
    errors.push({ name: 'name', message: 'Имя обязательно для заполнения' })
  }

  if (!formState.surname.trim()) {
    errors.push({ name: 'surname', message: 'Фамилия обязательна для заполнения' })
  }

  if (!formState.phone.trim()) {
    errors.push({ name: 'phone', message: 'Номер телефона обязателен для заполнения' })
  }

  if (formState.phone.trim() && !/^\+7\d{10}$/.test(formState.phone.trim())) {
    errors.push({ name: 'phone', message: 'Некорректный формат номера телефона' })
  }

  if (!email) {
    errors.push({ name: 'email', message: 'Почта обязательна для заполнения' })
  }

  if (email && !/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
    errors.push({ name: 'email', message: 'Некорректный формат почты' })
  }

  return errors
}

function stopResendTimer() {
  if (!resendInterval) {
    return
  }

  clearInterval(resendInterval)
  resendInterval = null
}

function startResendTimer() {
  stopResendTimer()
  remainingTime.value = 60
  resendInterval = setInterval(() => {
    if (remainingTime.value > 0) {
      remainingTime.value -= 1
    } else {
      stopResendTimer()
    }
  }, 1000)
}

function applySavedUser(user: ProfileUpdateResponse['user']) {
  auth.setAuthUser(user)
  state.name = user.name
  state.surname = user.surname ?? ''
  state.patronymic = user.patronymic ?? ''
  state.phone = user.phone
}

async function submitProfile() {
  if (isSaving.value) {
    return
  }

  isSaving.value = true
  serverError.value = ''

  try {
    const response = await apiFetch<ProfileUpdateResponse>('/api/auth/profile', {
      method: 'PATCH',
      body: {
        name: state.name.trim(),
        surname: state.surname.trim(),
        patronymic: state.patronymic.trim(),
        phone: state.phone.trim(),
        email: state.email.trim().toLowerCase()
      }
    })

    applySavedUser(response.user)

    if (response.emailVerification) {
      emailVerification.value = response.emailVerification
      code.value = ''
      startResendTimer()
      notifications.success('Код отправлен на новую почту')
      return
    }

    state.email = response.user.email ?? state.email
    emailVerification.value = null
    notifications.success('Данные сохранены')
  } catch (error: unknown) {
    serverError.value = readError(error, 'Не удалось сохранить данные')
  } finally {
    isSaving.value = false
  }
}

async function confirmEmail() {
  if (isConfirming.value || !emailVerification.value || !/^\d{6}$/.test(code.value)) {
    return
  }

  isConfirming.value = true
  serverError.value = ''

  try {
    const user = await apiFetch<ProfileUpdateResponse['user']>('/api/auth/verify/profile-email', {
      method: 'POST',
      body: {
        token: emailVerification.value.token,
        code: code.value
      }
    })

    applySavedUser(user)
    state.email = user.email ?? ''
    emailVerification.value = null
    code.value = ''
    stopResendTimer()
    notifications.success('Почта подтверждена')
  } catch (error: unknown) {
    serverError.value = readError(error, 'Не удалось подтвердить почту')
  } finally {
    isConfirming.value = false
  }
}

async function resendCode() {
  if (isResendDisabled.value || !emailVerification.value) {
    return
  }

  isResending.value = true
  serverError.value = ''

  try {
    emailVerification.value = await apiFetch<ProfileEmailVerification>('/api/auth/profile-email-code', {
      method: 'POST',
      body: {
        token: emailVerification.value.token
      }
    })
    code.value = ''
    startResendTimer()
  } catch (error: unknown) {
    serverError.value = readError(error, 'Не удалось отправить код ещё раз')
  } finally {
    isResending.value = false
  }
}

function backToForm() {
  emailVerification.value = null
  code.value = ''
  serverError.value = ''
  stopResendTimer()
}

onBeforeUnmount(() => {
  stopResendTimer()
})
</script>

<template>
  <article class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="space-y-1">
      <h2 class="text-lg font-semibold text-highlighted">
        Данные профиля
      </h2>
      <p class="text-sm text-muted">
        Новую почту нужно подтвердить кодом из письма.
      </p>
    </div>

    <UForm
      v-if="!emailVerification"
      :state="state"
      :validate="validate"
      class="mt-5 space-y-4"
      @submit="submitProfile"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField
          label="Имя"
          name="name"
          required
        >
          <UInput
            v-model="state.name"
            autocomplete="given-name"
            placeholder="Иван"
            size="lg"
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
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Отчество"
          name="patronymic"
        >
          <UInput
            v-model="state.patronymic"
            autocomplete="additional-name"
            placeholder="Иванович"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <PhoneInput
          v-model="state.phone"
          name="phone"
          label="Номер телефона"
          size="lg"
          autocomplete="tel"
          required
        />

        <UFormField
          label="Почта"
          name="email"
          required
          description="При смене отправим код подтверждения"
        >
          <UInput
            v-model="state.email"
            type="email"
            autocomplete="email"
            placeholder="you@example.com"
            size="lg"
            class="w-full"
          />
        </UFormField>
      </div>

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
        size="lg"
        :loading="isSaving"
        class="rounded-2xl"
      >
        Сохранить
      </UButton>
    </UForm>

    <form
      v-else
      class="mt-5 space-y-4"
      @submit.prevent="confirmEmail"
    >
      <p class="text-sm leading-6 text-muted">
        Имя, фамилия, отчество и телефон уже сохранены. Код для новой почты отправлен на
        <span class="font-medium text-primary">{{ maskEmail(emailVerification.email) }}</span>.
      </p>

      <UAlert
        color="neutral"
        variant="soft"
        icon="i-lucide-mail-warning"
        description="Если письма нет во входящих, проверьте папку «Спам»."
      />

      <UFormField
        label="Код подтверждения"
        required
      >
        <UPinInput
          v-model="otpModel"
          :length="6"
          type="number"
          otp
          autofocus
          size="lg"
        />
      </UFormField>

      <UAlert
        v-if="serverError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="serverError"
      />

      <div class="flex flex-wrap items-center gap-3">
        <UButton
          type="submit"
          color="primary"
          size="lg"
          :loading="isConfirming"
          :disabled="code.length !== 6 || isResending"
          class="rounded-2xl"
        >
          Подтвердить почту
        </UButton>

        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          size="lg"
          class="rounded-2xl"
          @click="backToForm"
        >
          Назад
        </UButton>
      </div>

      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <span>Не получили код?</span>
        <button
          type="button"
          class="font-medium text-primary transition hover:opacity-80 disabled:cursor-default disabled:text-muted"
          :disabled="isResendDisabled"
          @click="resendCode"
        >
          <span v-if="isResending">Отправляем код…</span>
          <span v-else-if="remainingTime > 0">Повторно отправить через {{ remainingTime }}с</span>
          <span v-else>Отправить новый</span>
        </button>
      </div>
    </form>
  </article>
</template>
