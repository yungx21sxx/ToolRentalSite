<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminStatisticsDashboard from '~/modules/admin/statistics/components/AdminStatisticsDashboard.vue'

definePageMeta({
  layout: 'admin',
  title: 'Статистика',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminStatisticsDashboard />
</template>
