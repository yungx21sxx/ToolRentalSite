<script setup lang="ts">
import type { AuthUserResponse } from '#shared/types/client/response/auth-user.response'
import { computed } from 'vue'
import { UDrawer, UModal } from '#components'
import { useAuth } from '~/common/auth/useAuth'
import useAuthStep from '../composables/useAuthStep'
import LoginForm from './LoginForm.vue'
import OtpConfirmForm from './OtpConfirmForm.vue'
import RegisrationForm from './RegisrationForm.vue'

const { isMobile } = useDevice()

const { authStep, updateAuthStep, resetAuthStep } = useAuthStep()
const auth = useAuth()

const modalOpen = computed({
  get: () => auth.authModalOpen,
  set: (value: boolean) => {
    if (value) {
      auth.openAuthModal()
      return
    }

    auth.closeAuthModal()
  }
})

const authTypeItems = [
  { label: 'Вход', value: 'LOGIN' },
  { label: 'Регистрация', value: 'REGISTRATION' }
]

const authTypeModel = computed({
  get: () => authStep.value.authType,
  set: (value: 'LOGIN' | 'REGISTRATION') => {
    updateAuthStep({
      ...authStep.value,
      authType: value
    })
  }
})

const isConfirmStep = computed(() => {
  return authStep.value.step === 'CONFIRM-CODE'
})

const overlayComponent = computed(() => {
  return isMobile ? UDrawer : UModal
})

const overlayUi = computed(() => {
  if (isMobile) {
    return {
      content: 'flex h-[92dvh] max-h-[92dvh] flex-col',
      body: 'flex min-h-0 flex-1 flex-col overflow-y-auto'
    }
  }

  return {
    content: 'sm:max-w-lg'
  }
})

function onLoginSuccess(email: string) {
  updateAuthStep({
    step: 'CONFIRM-CODE',
    authType: 'LOGIN',
    email
  })
}

function onRegistrationSuccess(email: string) {
  updateAuthStep({
    step: 'CONFIRM-CODE',
    authType: 'REGISTRATION',
    email
  })
}

async function onAuthSuccess(_userResponse: AuthUserResponse) {
  const { refreshAuthUser } = useAuth()
  await refreshAuthUser()
  resetAuthStep()
  auth.closeAuthModal()
}
</script>

<template>
  <component
    :is="overlayComponent"
    v-model:open="modalOpen"
    :title="isMobile ? '' : 'Авторизация'"
    :dismissible="!auth.isLoading"
    :ui="overlayUi"
  >
    <template #body>
      <div class="space-y-6">
        <div
          v-if="!isConfirmStep"
          class="space-y-5"
        >
          <div class="space-y-2 text-center">
            <h2 class="text-2xl font-semibold text-highlighted">
              Войти или создать аккаунт
            </h2>
          </div>

          <UTabs
            v-model="authTypeModel"
            :items="authTypeItems"
            color="primary"
            variant="pill"
            size="md"
            :content="false"
            class="w-full"
            :ui="{
              list: 'grid grid-cols-2 w-full',
              trigger: 'justify-center rounded-2xl'
            }"
          />

          <LoginForm
            v-if="authTypeModel === 'LOGIN'"
            @on-success="onLoginSuccess"
          />

          <RegisrationForm
            v-else
            @on-success="onRegistrationSuccess"
          />
        </div>

        <OtpConfirmForm
          v-else
          @on-success="onAuthSuccess"
        />

        <p class="text-center text-xs leading-5 text-muted">
          Совершая авторизацию, вы соглашаетесь c
          <NuxtLink to="/obrabotka-personalnyh-dannyh">
            обработкой персональных данных
          </NuxtLink> и
          <NuxtLink to="/polzovatelskoe-soglashenie">
            условиями пользовательских соглашений
          </NuxtLink>
        </p>
      </div>
    </template>
  </component>
</template>
