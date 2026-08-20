<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CheckoutCustomerFormState } from '../types/checkout-form'

import { computed, watch } from 'vue'
import { useAuth } from '~/common/auth/useAuth'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'

const props = defineProps<{
  orderType: OrderType
}>()

const authStore = useAuth()
const state = defineModel<CheckoutCustomerFormState>({
  required: true,
  default: () => ({
    deliveryAddress: '',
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

watch(
  () => authStore.user,
  () => {
    fillFromAuthUser()
  },
  { immediate: true }
)
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
    <div class="space-y-4">
      <UFormField
        v-if="isDelivery"
        label="Адрес доставки"
        name="deliveryAddress"
      >
        <UTextarea
          v-model="state.deliveryAddress"
          :rows="3"
          autoresize
          placeholder="Укажите полный адрес доставки, подъезд, этаж, код домофона и другие детали."
          class="w-full"
        />
      </UFormField>

      <div class="space-y-1">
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

      <UAlert
        v-else
        color="neutral"
        variant="soft"
        icon="i-lucide-info"
        description="Вы не авторизованы, поэтому поля остались пустыми."
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField
          label="Имя"
          name="name"
        >
          <UInput
            v-model="state.name"
            placeholder="Иван"
            size="xl"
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
            size="xl"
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
            size="xl"
            class="w-full"
          />
        </UFormField>

        <PhoneInput
          v-model="state.phone"
          name="phone"
          label="Телефон"
          size="xl"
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

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <div class="flex items-start gap-3">
          <UCheckbox
            v-model="state.agreeToPolicies"
            name="agreeToPolicies"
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
      </div>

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
    </div>
  </div>
</template>
