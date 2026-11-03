<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'
import AdminBookingForm from '~/modules/admin/booking-crud/components/AdminBookingForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Редактировать бронь',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const bookingId = computed(() => String(route.params.uuid ?? ''))
</script>

<template>
  <AdminBookingForm
    mode="edit"
    :booking-id="bookingId"
  />
</template>
