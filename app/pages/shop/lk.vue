<script lang="ts" setup>
import { SCOPES } from '#shared/auth/scopes'

import LkPage from '~/modules/lk/components/LkPage.vue'

definePageMeta({
  requiredScopes: [SCOPES.AUTH]
})
</script>

<template>
  <LkPage />
</template>
