<script lang="ts" setup>
import type { AdminUserSearchItemResponse } from '#shared/types/admin/response/user-search-response'
import type { AdminCreatedUser } from '#shared/types/admin/user-crud'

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
  <div class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-1.5">
        <h3 class="text-lg font-semibold tracking-tight text-highlighted">
          Клиент
        </h3>
        <p class="text-sm leading-relaxed text-muted">
          Найдите клиента или создайте нового.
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
      <div class="border-t border-dashed border-default pt-4 md:rounded-2xl md:border md:border-dashed md:border-default md:p-4 md:pt-4">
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
