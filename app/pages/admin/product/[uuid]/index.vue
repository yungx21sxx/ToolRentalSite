<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'

import AdminProductOverview from '~/modules/admin/product-overview/components/AdminProductOverview.vue'

definePageMeta({
  layout: 'admin',
  title: 'Товар',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const productId = computed(() => String(route.params.uuid ?? ''))
</script>

<template>
  <AdminProductOverview :product-id="productId" />
</template>
