<script lang="ts" setup>
import type { DeliverySettings, UpdateDeliverySettingsDto } from '#shared/types/delivery-settings'

import { computed, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useSiteStore } from '~/common/stores/site'

const open = defineModel<boolean>('open', { required: true })

const siteStore = useSiteStore()
const notifications = useNotificationStore()

const form = ref<UpdateDeliverySettingsDto>({
  freeDistanceKm: 5,
  pricePerKm: 50,
  maxDistanceKm: 30
})
const isSaving = ref(false)
const errorMessage = ref('')

const canSave = computed(() => {
  return form.value.freeDistanceKm >= 0
    && form.value.pricePerKm >= 0
    && form.value.maxDistanceKm >= 1
    && form.value.freeDistanceKm <= form.value.maxDistanceKm
    && !isSaving.value
})

watch(open, (isOpen) => {
  if (!isOpen) {
    return
  }

  const settings = siteStore.deliverySettings
  form.value = {
    freeDistanceKm: settings.freeDistanceKm,
    pricePerKm: settings.pricePerKm,
    maxDistanceKm: settings.maxDistanceKm
  }
  errorMessage.value = ''
})

async function save() {
  if (!canSave.value) {
    return
  }

  isSaving.value = true
  errorMessage.value = ''

  try {
    const response = await apiFetch<DeliverySettings>('/api/admin/delivery-settings', {
      method: 'PUT',
      body: form.value
    })

    siteStore.setDeliverySettings(response)
    notifications.success('Настройки доставки сохранены')
    open.value = false
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить настройки доставки'
  } finally {
    isSaving.value = false
  }
}

const { isMobile } = useDevice()
</script>

<template>
  <UModal
  :fullscreen="isMobile"
    v-model:open="open"
    title="Настройки доставки"
    description="Бесплатный радиус, цена за километр и максимальная дистанция."
  >
    <template #body>
      <div class="space-y-4">
        <UFormField
          label="Бесплатные километры"
          help="Радиус бесплатной доставки от пункта выдачи"
        >
          <UInput
            v-model.number="form.freeDistanceKm"
          
            type="number"
            min="0"
            step="1"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Стоимость километра, ₽"
          help="Цена за каждый км сверх бесплатного радиуса"
        >
          <UInput
            v-model.number="form.pricePerKm"
            type="number"
            min="0"
            step="1"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Максимальная дистанция, км"
          help="Дальше этой дистанции доставка недоступна"
        >
          <UInput
            v-model.number="form.maxDistanceKm"
            type="number"
            min="1"
            step="1"
            class="w-full"
          />
        </UFormField>

        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
          :title="errorMessage"
        />
      </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :disabled="isSaving"
          @click="open = false"
        >
          Отмена
        </UButton>
        <UButton
          color="primary"
          :loading="isSaving"
          :disabled="!canSave"
          @click="save"
        >
          Сохранить
        </UButton>
      </div>
    </template>
  </UModal>
</template>
