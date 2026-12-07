<script lang="ts" setup>
import type { Form } from '@nuxt/ui'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CheckoutCustomerFormState } from '../types/checkout-form'

import { computed, ref, watch } from 'vue'
import { useAuth } from '~/common/auth/useAuth'
import DeliveryQuoteField from '~/common/ui/delivery/DeliveryQuoteField.vue'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'

interface FormError {
  name?: string
  message: string
}

const props = defineProps<{
  orderType: OrderType
}>()

const authStore = useAuth()
const form = ref<Form<CheckoutCustomerFormState> | null>(null)
const state = defineModel<CheckoutCustomerFormState>({
  required: true,
  default: () => ({
    deliveryQuote: null,
    name: '',
    surname: '',
    email: '',
    phone: '',
    comment: '',
    agreeToPolicies: false
  })
})

const isDelivery = computed(() => {
  return props.orderType === 'delivery'
})

function fillFromAuthUser() {
  if (!authStore.user) {
    return
  }

  if (!state.value.name) {
    state.value.name = authStore.user.name ?? ''
  }

  if (!state.value.surname) {
    state.value.surname = authStore.user.surname ?? ''
  }

  if (!state.value.email) {
    state.value.email = authStore.user.email ?? ''
  }

  if (!state.value.phone) {
    state.value.phone = authStore.user.phone ?? ''
  }
}

function validateForm(formState: CheckoutCustomerFormState): FormError[] {
  const errors: FormError[] = []
  const name = formState.name.trim()
  const email = formState.email.trim()
  const phoneDigits = formState.phone.replace(/\D/g, '')

  if (props.orderType === 'delivery' && !formState.deliveryQuote) {
    errors.push({
      name: 'deliveryAddress',
      message: 'Укажите адрес доставки'
    })
  }

  if (!name) {
    errors.push({
      name: 'name',
      message: 'Имя обязательно для заполнения'
    })
  }

  if (!email) {
    errors.push({
      name: 'email',
      message: 'Почта обязательна для заполнения'
    })
  } else if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
    errors.push({
      name: 'email',
      message: 'Некорректный формат почты'
    })
  }

  if (!phoneDigits) {
    errors.push({
      name: 'phone',
      message: 'Телефон обязателен для заполнения'
    })
  } else if (phoneDigits.length < 11) {
    errors.push({
      name: 'phone',
      message: 'Укажите телефон полностью'
    })
  }

  if (!formState.agreeToPolicies) {
    errors.push({
      name: 'agreeToPolicies',
      message: 'Нужно согласие с обработкой данных и пользовательским соглашением'
    })
  }

  return errors
}

function validate() {
  const errors = validateForm(state.value)
  form.value?.setErrors(errors)

  return errors.length === 0
}

defineExpose({
  validate
})

watch(
  () => authStore.user,
  () => {
    fillFromAuthUser()
  },
  { immediate: true }
)
</script>

<template>
  <div >
    <UForm
      ref="form"
      :state="state"
      :validate="validateForm"
      class="space-y-4"
      @submit.prevent
    >
      <DeliveryQuoteField
        v-if="isDelivery"
        v-model="state.deliveryQuote"
        variant="customer"
        name="deliveryAddress"
      />

      <div class="flex items-center gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UIcon name="i-lucide-user-round" class="size-5" />
        </span>
        <h2 class="text-xl font-semibold text-highlighted">
          Контактные данные
        </h2>
      </div>

      <UAlert
        v-if="authStore.isAuth"
        color="success"
        variant="soft"
        icon="i-lucide-badge-check"
        description="Поля автоматически заполнены из профиля авторизованного пользователя."
      />
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField
          label="Имя"
          name="name"
        >
          <UInput
            v-model="state.name"
            placeholder="Иван"
            size="md"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Фамилия"
          name="surname"
        >
          <UInput
            v-model="state.surname"
            placeholder="Иванов"
            size="md"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Почта"
          name="email"
        >
          <UInput
            v-model="state.email"
            type="email"
            placeholder="you@example.com"
            size="md"
            class="w-full"
          />
        </UFormField>

        <PhoneInput
          v-model="state.phone"
          name="phone"
          label="Телефон"
          size="md"
          autocomplete="tel"
        />
      </div>

      <UAlert
        v-if="!authStore.isAuth"
        color="primary"
        variant="soft"
        icon="i-lucide-user-plus"
        description="После ввода почты для вас будет создан личный кабинет. В нём можно будет отслеживать статус заказа."
      />

      <UFormField name="agreeToPolicies">
        <div class="flex items-start gap-3 rounded-2xl border border-default bg-neutral-50 p-4">
          <UCheckbox
            v-model="state.agreeToPolicies"
            class="pt-0.5"
          />

          <p class="text-sm leading-6 text-highlighted">
            Я соглашаюсь с обработкой персональных данных и принимаю
            <NuxtLink
              to="/privacy-policy"
              class="text-primary hover:underline"
            >
              политику конфиденциальности
            </NuxtLink>
            и
            <NuxtLink
              to="/terms-of-service"
              class="text-primary hover:underline"
            >
              пользовательское соглашение
            </NuxtLink>.
          </p>
        </div>
      </UFormField>

      <UFormField
        label="Комментарий к заявке"
        name="comment"
        hint="Необязательно"
      >
        <UTextarea
          v-model="state.comment"
          :rows="5"
          autoresize
          placeholder="Например: нужна ранняя выдача, позвоните перед подтверждением, подготовьте комплект заранее."
          class="w-full"
        />
      </UFormField>
    </UForm>
  </div>
</template>
