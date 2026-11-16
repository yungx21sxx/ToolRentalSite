<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'
import AdminCategoryManager from '~/modules/admin/settings/components/AdminCategoryManager.vue'

definePageMeta({
  layout: 'admin',
  title: 'Категории',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})
</script>

<template>
  <AdminCategoryManager />
</template>
