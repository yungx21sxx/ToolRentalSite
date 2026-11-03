<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'

import AdminProductForm from '~/modules/admin/product-crud/components/AdminProductForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Редактировать товар',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const productId = computed(() => String(route.params.uuid ?? ''))
</script>

<template>
  <AdminProductForm
    mode="edit"
    :product-id="productId"
  />
</template>
