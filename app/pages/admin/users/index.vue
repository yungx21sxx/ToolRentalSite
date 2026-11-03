<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminUsersTable from '~/modules/admin/users/components/AdminUsersTable.vue'

definePageMeta({
  layout: 'admin',
  title: 'Пользователи',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminUsersTable />
</template>
