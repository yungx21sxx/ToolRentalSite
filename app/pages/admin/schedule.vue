<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'

import AdminScheduleCalendar from '~/modules/admin/schedule/components/AdminScheduleCalendar.vue'

definePageMeta({
  layout: 'admin',
  title: 'График',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminScheduleCalendar />
</template>
