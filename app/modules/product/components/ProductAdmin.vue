<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'

import { useAuth } from '~/common/auth/useAuth'
import AdminProductBookingsTable from '~/modules/admin/bookings/components/AdminProductBookingsTable.vue'

const route = useRoute()
const authStore = useAuth()

const productUUID = computed(() => String(route.params.uuid ?? ''))
const isVisible = computed(() => authStore.isAdmin && Boolean(productUUID.value))
</script>

<template>
  <section
    v-if="isVisible"
    class="space-y-4"
  >
    <div class="rounded-3xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <p class="text-xs font-medium uppercase tracking-wide text-primary">
            Режим администратора
          </p>
          <h2 class="text-lg font-semibold text-highlighted">
            Управление бронированиями товара
          </h2>
          <p class="text-sm text-muted">
            Ниже показаны все брони, в которых участвует текущий товар.
          </p>
        </div>

        <UButton
          :to="`/admin/product/${productUUID}`"
          color="primary"
          variant="soft"
          icon="i-lucide-pencil"
          class="rounded-2xl"
        >
          Редактировать товар
        </UButton>
      </div>
    </div>

    <AdminProductBookingsTable :product-id="productUUID" />
  </section>
</template>
