<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminBookingsTable from '~/modules/admin/bookings/components/AdminBookingsTable.vue'

definePageMeta({
  layout: 'admin',
  title: 'Брони',
  requiredScopes: [SCOPES.ADMIN]
})
</script>

<template>
  <AdminBookingsTable />
</template>
