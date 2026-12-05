<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from '#app'
import { SCOPES } from '#shared/auth/scopes'
import { useAuth } from '~/common/auth/useAuth'
import AdminBookingForm from '~/modules/admin/booking-crud/components/AdminBookingForm.vue'

definePageMeta({
  layout: 'admin',
  title: 'Редактировать бронь',
  requiredScopes: [SCOPES.ADMIN, SCOPES.EMPLOYEE]
})

const route = useRoute()
const auth = useAuth()
const bookingId = computed(() => String(route.params.uuid ?? ''))

const canOpenBooking = computed(() => {
  return Boolean(auth.user) && auth.hasRequiredScopes([SCOPES.ADMIN, SCOPES.EMPLOYEE])
})
</script>

<template>
  <AdminBookingForm
    v-if="canOpenBooking"
    mode="edit"
    :booking-id="bookingId"
  />

  <section
    v-else
    class="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-default bg-default p-8 text-center shadow-sm"
  >
    <div class="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
      <UIcon
        name="i-lucide-lock-keyhole"
        class="size-7"
      />
    </div>
    <div class="space-y-2">
      <h1 class="text-xl font-semibold text-highlighted">
        Нужна авторизация
      </h1>
      <p class="text-sm text-muted">
        Чтобы открыть бронь, войдите под аккаунтом администратора или сотрудника.
      </p>
    </div>
    <UButton
      color="primary"
      size="lg"
      icon="i-lucide-log-in"
      class="rounded-2xl"
      @click="auth.openAuthModal()"
    >
      Авторизоваться
    </UButton>
  </section>
</template>
