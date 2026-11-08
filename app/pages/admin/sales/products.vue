<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminProductsTable from '~/modules/admin/product-overview/components/AdminProductsTable.vue'

definePageMeta({
  layout: 'admin',
  title: 'Товары',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminProductsTable sale-only />
</template>
