<script lang="ts" setup>
import type { AdminCreatedUser } from '#shared/types/admin/user-crud'
import type { AdminUserSearchItemResponse } from '#shared/types/admin/response/user-search-response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import AdminUserCreateModal from '~/common/admin/AdminUserCreateModal.vue'
import UserSearchModal from '~/common/admin/UserSearchModal.vue'
import { useAdminBookingFormStore } from '../stores/booking-form'

const bookingFormStore = useAdminBookingFormStore()
const { state } = storeToRefs(bookingFormStore)

const isUserSearchOpen = ref(false)
const isCreateUserOpen = ref(false)

const hasLinkedUser = computed(() => Boolean(state.value.clientId.trim()))

function handleUserSelect(payload: AdminUserSearchItemResponse) {
  bookingFormStore.selectUser(payload)
}

function handleUserCreated(user: AdminCreatedUser) {
  bookingFormStore.selectUser({
    uuid: user.id,
    name: user.name,
    surname: user.surname,
    patronymic: user.patronymic,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email
  })
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h3 class="text-lg font-semibold text-highlighted">
          Клиент
        </h3>
        <p class="text-sm text-muted">
          Найдите клиента или создайте нового. Если телефон или почта уже есть, к брони привяжется этот пользователь.
        </p>
      </div>

      <div class="flex shrink-0 flex-wrap gap-2">
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          icon="i-lucide-search"
          class="justify-center"
          @click="isUserSearchOpen = true"
        >
          Выбрать пользователя
        </UButton>

        <UButton
          type="button"
          color="primary"
          variant="soft"
          icon="i-lucide-user-plus"
          class="justify-center"
          @click="isCreateUserOpen = true"
        >
          Создать клиента
        </UButton>
      </div>
    </div>

    <UFormField
      name="clientId"
      class="mt-5"
    >
      <div class="rounded-2xl border border-dashed border-default p-4">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 space-y-1">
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
              Клиент не выбран
            </p>
          </div>

          <UButton
            v-if="hasLinkedUser"
            type="button"
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            class="shrink-0"
            @click="bookingFormStore.clearSelectedUser()"
          >
            Отвязать
          </UButton>
        </div>
      </div>
    </UFormField>

    <UFormField
      label="Комментарий"
      name="comment"
      class="mt-5"
    >
      <UTextarea
        v-model="state.comment"
        :rows="4"
        autoresize
        placeholder="Внутренний комментарий по броне"
        class="w-full"
      />
    </UFormField>

    <UserSearchModal
      v-model:open="isUserSearchOpen"
      @select="handleUserSelect"
    />

    <AdminUserCreateModal
      v-model:open="isCreateUserOpen"
      @success="handleUserCreated"
    />
  </div>
</template>
