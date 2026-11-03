<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'

import AdminUserInfo from '~/modules/admin/users/components/AdminUserInfo.vue'

definePageMeta({
  layout: 'admin',
  title: 'Пользователь',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const userId = computed(() => String(route.params.uuid ?? ''))
</script>

<template>
  <AdminUserInfo :user-id="userId" />
</template>
