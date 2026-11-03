<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminProductForm from '~/modules/admin/product-crud/components/AdminProductForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Создать товар',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminProductForm mode="create" />
</template>
