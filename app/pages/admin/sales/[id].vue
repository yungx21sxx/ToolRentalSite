<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'
import AdminSaleOrderForm from '~/modules/admin/sale-order-crud/components/AdminSaleOrderForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Редактировать продажу',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const saleOrderId = computed(() => String(route.params.id ?? ''))
</script>

<template>
  <AdminSaleOrderForm :sale-order-id="saleOrderId" />
</template>
