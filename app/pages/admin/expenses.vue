<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminExpensesDashboard from '~/modules/admin/expenses/components/AdminExpensesDashboard.vue'

definePageMeta({
  layout: 'admin',
  title: 'Расходы',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminExpensesDashboard />
</template>
