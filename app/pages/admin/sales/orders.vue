<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminSaleOrdersTable from '~/modules/admin/sale-orders/components/AdminSaleOrdersTable.vue'

definePageMeta({
  layout: 'admin',
  title: 'Продажи',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminSaleOrdersTable />
</template>
