<script lang="ts" setup>
import type { AdminRentalPointResponse } from '#shared/types/admin/rental-point-crud'

import { reactive, ref } from 'vue'

import { ApiError } from '~/common/api/client'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { createAdminRentalPointRequest } from '../api/rental-points.api'
import { readCoordinatePair } from '../utils/coordinates'

const emit = defineEmits<{
  created: [rentalPoint: AdminRentalPointResponse]
}>()

const notifications = useNotificationStore()
const accordionItems = [{
  label: 'Добавить пункт проката',
  value: 'create-rental-point'
}]

const isSubmitting = ref(false)
const submitError = ref('')
const state = reactive({
  label: '',
  address: '',
  lat: '',
  lng: ''
})

function resetState() {
  state.label = ''
  state.address = ''
  state.lat = ''
  state.lng = ''
  submitError.value = ''
}

async function submit() {
  if (isSubmitting.value) {
    return
  }

  submitError.value = ''
  const coordinates = readCoordinatePair(state.lat, state.lng)

  if (!coordinates.ok) {
    submitError.value = coordinates.error
    return
  }

  isSubmitting.value = true

  try {
    const rentalPoint = await createAdminRentalPointRequest({
      label: state.label,
      address: state.address,
      lat: coordinates.lat,
      lng: coordinates.lng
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
  <UAccordion
    :items="accordionItems"
    :ui="{
      item: 'rounded-2xl bg-elevated/40 px-4',
      trigger: 'py-4 font-medium text-highlighted',
      body: 'pb-4 pt-0'
    }"
  >
    <template #body>
      <p class="mb-4 text-sm text-muted">
        Новая точка создается сразу и после успеха появится в списке остатков.
      </p>

      <div class="grid gap-4 lg:grid-cols-2">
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

        <UFormField label="Широта">
          <UInput
            v-model="state.lat"
            placeholder="45.231847"
            size="lg"
            class="w-full"
            :disabled="isSubmitting"
          />
        </UFormField>

        <UFormField label="Долгота">
          <UInput
            v-model="state.lng"
            placeholder="38.998182"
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
    </template>
  </UAccordion>
</template>
