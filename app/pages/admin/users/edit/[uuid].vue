<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'

import AdminUserForm from '~/modules/admin/users/components/AdminUserForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Редактировать пользователя',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const userId = computed(() => String(route.params.uuid ?? ''))
</script>

<template>
  <AdminUserForm
    mode="edit"
    :user-id="userId"
  />
</template>
