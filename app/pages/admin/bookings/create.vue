<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminBookingForm from '~/modules/admin/booking-crud/components/AdminBookingForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Создать бронь',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminBookingForm mode="create" />
</template>
