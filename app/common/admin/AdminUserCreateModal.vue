<script lang="ts" setup>
import type { AdminCreatedUser } from '#shared/types/admin/user-crud'

import AdminUserForm from '~/common/admin/AdminUserForm.vue'

withDefaults(defineProps<{
  linkExistingLabel?: string
}>(), {
  linkExistingLabel: 'Привязать к брони'
})

const emit = defineEmits<{
  success: [user: AdminCreatedUser]
}>()

const open = defineModel<boolean>('open', {
  default: false
})

function onSuccess(user: AdminCreatedUser) {
  open.value = false
  emit('success', user)
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Новый пользователь"
    description="Карточка создаётся без перехода на другую страницу."
    :ui="{
      content: 'sm:max-w-5xl',
      body: 'p-5 sm:p-6'
    }"
  >
    <template #body>
      <AdminUserForm
        mode="create"
        embedded
        :link-existing-label="linkExistingLabel"
        @success="onSuccess"
      />
    </template>
  </UModal>
</template>
