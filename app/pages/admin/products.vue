<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminProductsTable from '~/modules/admin/product-overview/components/AdminProductsTable.vue'

definePageMeta({
  layout: 'admin',
  title: 'Инвентарь',
  requiredScopes: [SCOPES.ADMIN]
})
</script>

<template>
  <AdminProductsTable />
</template>
