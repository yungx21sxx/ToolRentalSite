<script lang="ts" setup>
import type { AdminCreatedUser } from '#shared/types/admin/user-crud'

import { navigateTo } from '#app'
import { SCOPES } from '#shared/auth/scopes'

import AdminUserForm from '~/common/admin/AdminUserForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Создать пользователя',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

async function onUserCreated(user: AdminCreatedUser) {
  await navigateTo(`/admin/users/${user.id}`)
}
</script>

<template>
  <AdminUserForm
    mode="create"
    @success="onUserCreated"
  />
</template>
