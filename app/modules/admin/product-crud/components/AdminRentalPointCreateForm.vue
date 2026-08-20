<script lang="ts" setup>
import type { AdminRentalPointResponse } from '#shared/types/admin/rental-point-crud'

import { reactive, ref } from 'vue'

import { ApiError } from '~/common/api/client'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { createAdminRentalPointRequest } from '../api/rental-points.api'

const emit = defineEmits<{
  created: [rentalPoint: AdminRentalPointResponse]
}>()

const notifications = useNotificationStore()

const isSubmitting = ref(false)
const submitError = ref('')
const state = reactive({
  label: '',
  address: ''
})

function resetState() {
  state.label = ''
  state.address = ''
  submitError.value = ''
}

async function submit() {
  if (isSubmitting.value) {
    return
  }

  submitError.value = ''
  isSubmitting.value = true

  try {
    const rentalPoint = await createAdminRentalPointRequest({
      label: state.label,
      address: state.address
    })

    emit('created', rentalPoint)
    notifications.success('Пункт проката создан')
    resetState()
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось создать пункт проката'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="rounded-2xl border border-dashed border-default p-4">
    <div class="space-y-2">
      <h4 class="font-medium text-highlighted">
        Добавить пункт проката
      </h4>
      <p class="text-sm text-muted">
        Новая точка создается сразу и после успеха появится в списке остатков.
      </p>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <UFormField label="Короткое название">
        <UInput
          v-model="state.label"
          placeholder="Например, Широкая 23/1А"
          size="lg"
          class="w-full"
          :disabled="isSubmitting"
        />
      </UFormField>

      <UFormField label="Полный адрес">
        <UInput
          v-model="state.address"
          placeholder="Станица Новотитаровская, Широкая улица, 23/1А"
          size="lg"
          class="w-full"
          :disabled="isSubmitting"
        />
      </UFormField>
    </div>

    <UAlert
      v-if="submitError"
      color="error"
      variant="soft"
      icon="i-lucide-circle-alert"
      class="mt-4"
      :description="submitError"
    />

    <div class="mt-4 flex flex-wrap gap-3">
      <UButton
        type="button"
        color="primary"
        variant="soft"
        icon="i-lucide-plus"
        class="rounded-2xl"
        :loading="isSubmitting"
        @click="submit"
      >
        Создать пункт проката
      </UButton>
    </div>
  </div>
</template>
