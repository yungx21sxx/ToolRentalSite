<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminUserForm from '~/modules/admin/users/components/AdminUserForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Создать пользователя',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminUserForm mode="create" />
</template>
