<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminSaleOrderForm from '~/modules/admin/sale-order-crud/components/AdminSaleOrderForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Создать продажу',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminSaleOrderForm />
</template>
