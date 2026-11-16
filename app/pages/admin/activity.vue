<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminActivityJournal from '~/modules/admin/activity/components/AdminActivityJournal.vue'

definePageMeta({
  layout: 'admin',
  title: 'Журнал действий',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminActivityJournal />
</template>
