<script lang="ts" setup>
import type { AdminUserSearchItemResponse } from '#shared/types/admin/response/user-search-response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import UserSearchModal from '~/common/admin/UserSearchModal.vue'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'
import { useAdminBookingFormStore } from '../stores/booking-form'

const bookingFormStore = useAdminBookingFormStore()
const { state } = storeToRefs(bookingFormStore)

const isUserSearchOpen = ref(false)

const hasLinkedUser = computed(() => Boolean(state.value.clientId.trim()))
const isDelivery = computed(() => state.value.orderType === 'delivery')

function handleUserSelect(payload: AdminUserSearchItemResponse) {
  bookingFormStore.selectUser(payload)
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
    <div class="space-y-2">
      <h3 class="text-lg font-semibold text-highlighted">
        Клиент
      </h3>
      <p class="text-sm text-muted">
        Можно привязать существующего пользователя или заполнить данные вручную. Привязка пользователя необязательна.
      </p>
    </div>

    <div class="mt-5 space-y-4">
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

      <div class="rounded-2xl border border-dashed border-default p-4">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="space-y-1">
            <p class="text-sm text-muted">
              Выбранный пользователь
            </p>
            <p
              v-if="hasLinkedUser"
              class="font-medium text-highlighted"
            >
              {{ state.clientFullName }}
            </p>
            <div
              v-if="hasLinkedUser"
              class="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted"
            >
              <span v-if="state.customerPhone">{{ state.customerPhone }}</span>
              <span v-if="state.customerEmail">{{ state.customerEmail }}</span>
            </div>
            <p
              v-else
              class="text-sm text-muted"
            >
              Пользователь не выбран
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <UButton
              type="button"
              color="neutral"
              variant="outline"
              icon="i-lucide-search"
              @click="isUserSearchOpen = true"
            >
              Выбрать пользователя
            </UButton>

            <UButton
              v-if="hasLinkedUser"
              type="button"
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              @click="bookingFormStore.clearSelectedUser()"
            >
              Отвязать
            </UButton>
          </div>
        </div>
      </div>

      <UAlert
        v-if="hasLinkedUser"
        color="primary"
        variant="soft"
        icon="i-lucide-info"
        description="При выборе пользователя имя, фамилия, отчество, телефон и почта автоматически подставляются в форму. При необходимости их можно отредактировать вручную."
      />

      <div class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <UFormField
          label="Имя"
          name="customerFirstName"
          :required="!hasLinkedUser"
        >
          <UInput
            v-model="state.customerFirstName"
            placeholder="Иван"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Фамилия"
          name="customerSurname"
          :required="!hasLinkedUser"
        >
          <UInput
            v-model="state.customerSurname"
            placeholder="Иванов"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Отчество"
          name="customerPatronymic"
        >
          <UInput
            v-model="state.customerPatronymic"
            placeholder="Иванович"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <PhoneInput
          v-model="state.customerPhone"
          name="customerPhone"
          label="Телефон клиента"
          size="lg"
          autocomplete="tel"
          :required="!hasLinkedUser"
        />

        <UFormField
          label="Почта клиента"
          name="customerEmail"
          class="xl:col-span-2"
        >
          <UInput
            v-model="state.customerEmail"
            type="email"
            placeholder="user@example.com"
            size="lg"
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
            :rows="4"
            autoresize
            placeholder="Внутренний комментарий по броне"
            class="w-full"
          />
        </UFormField>
      </div>
    </div>

    <UserSearchModal
      v-model:open="isUserSearchOpen"
      @select="handleUserSelect"
    />
  </div>
</template>
