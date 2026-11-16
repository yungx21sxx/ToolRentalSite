<script setup lang="ts">
import type { DeliveryQuote, DeliveryQuoteResponse } from '#shared/types/delivery-quote'
import type { AddressSelectValue } from '~/common/ui/inputs/AddressSelect.vue'

import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import AddressSelect from '~/common/ui/inputs/AddressSelect.vue'
import { formatPrice } from '~/common/utils/prices'

const props = withDefaults(defineProps<{
  variant: 'admin' | 'customer'
  label?: string
  name?: string
  error?: string | boolean
  required?: boolean
  savedAddress?: string | null
  savedCost?: number | null
}>(), {
  label: 'Адрес доставки',
  name: undefined,
  error: false,
  required: false,
  savedAddress: null,
  savedCost: null
})

const model = defineModel<DeliveryQuote | null>({
  default: null
})

const addressDraft = defineModel<string>('addressDraft', {
  default: ''
})

const measureFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 1
})

const address = ref<AddressSelectValue | null>(toSelectValue(model.value))
const isQuoting = ref(false)
const quoteError = ref('')

let requestId = 0

const savedAddressText = computed(() => {
  return props.savedAddress?.trim() || ''
})

const fieldError = computed(() => {
  return quoteError.value || props.error || undefined
})

if (address.value) {
  addressDraft.value = address.value.address
}

watch(address, (value) => {
  addressDraft.value = value?.address ?? ''
  void loadQuote(value)
})

onBeforeUnmount(() => {
  requestId += 1
})

function toSelectValue(quote: DeliveryQuote | null): AddressSelectValue | null {
  if (!quote) {
    return null
  }

  return {
    address: quote.address,
    name: quote.address,
    description: quote.rentalPointLabel,
    longitude: quote.longitude,
    latitude: quote.latitude
  }
}

function formatKm(value: number) {
  return `${measureFormatter.format(value)} км`
}

function formatMinutes(value: number) {
  return `${measureFormatter.format(value)} мин`
}

async function loadQuote(value: AddressSelectValue | null) {
  const currentRequestId = ++requestId

  if (!value) {
    isQuoting.value = false
    quoteError.value = ''
    model.value = null
    return
  }

  isQuoting.value = true
  quoteError.value = ''
  model.value = null

  try {
    const quote = await apiFetch<DeliveryQuoteResponse>('/api/delivery/quote', {
      method: 'POST',
      body: {
        longitude: value.longitude,
        latitude: value.latitude
      }
    })

    if (currentRequestId !== requestId) {
      return
    }

    model.value = {
      address: value.address,
      latitude: value.latitude,
      longitude: value.longitude,
      rentalPointId: quote.rentalPointId,
      rentalPointLabel: quote.rentalPointLabel,
      distanceKm: quote.distanceKm,
      durationMinutes: quote.durationMinutes,
      cost: quote.cost,
      distanceCost: quote.distanceCost,
      trafficCost: quote.trafficCost
    }
  } catch (error) {
    if (currentRequestId !== requestId) {
      return
    }

    model.value = null
    quoteError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось посчитать доставку.'
  } finally {
    if (currentRequestId === requestId) {
      isQuoting.value = false
    }
  }
}
</script>

<template>
  <div class="space-y-3">
    <AddressSelect
      v-model="address"
      :label="label"
      :name="name"
      :error="fieldError"
      :required="required"
    />

    <p
      v-if="isQuoting"
      class="text-sm text-muted"
    >
      Считаем доставку…
    </p>

    <div
      v-else-if="model"
      class="rounded-2xl border border-default bg-neutral-50 p-4"
    >
      <div class="space-y-2 text-sm">
        <div class="flex items-start justify-between gap-3">
          <span class="text-muted">Ближайший пункт</span>
          <span class="text-right font-medium text-highlighted">{{ model.rentalPointLabel }}</span>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Расстояние</span>
          <span class="font-medium text-highlighted">{{ formatKm(model.distanceKm) }}</span>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Время в пути</span>
          <span class="font-medium text-highlighted">{{ formatMinutes(model.durationMinutes) }}</span>
        </div>
        <template v-if="variant === 'admin'">
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Километры сверх 5 км</span>
            <span class="font-medium text-highlighted">{{ formatPrice(model.distanceCost) }} ₽</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <span class="text-muted">Минуты пробки</span>
            <span class="font-medium text-highlighted">{{ formatPrice(model.trafficCost) }} ₽</span>
          </div>
        </template>
        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Итого</span>
          <span class="font-medium text-highlighted">{{ formatPrice(model.cost) }} ₽</span>
        </div>
      </div>
      <p
        v-if="variant === 'customer'"
        class="mt-3 text-xs text-muted"
      >
        Сумма предварительная и зависит от времени выезда и пробок.
      </p>
    </div>

    <div
      v-else-if="!address && savedAddressText"
      class="rounded-2xl border border-default bg-neutral-50 p-4 text-sm"
    >
      <p class="text-xs font-medium uppercase tracking-wide text-muted">
        Сохранённый адрес
      </p>
      <p class="mt-2 font-medium text-highlighted">
        {{ savedAddressText }}
      </p>
      <p
        v-if="typeof savedCost === 'number'"
        class="mt-2 text-muted"
      >
        Доставка: {{ formatPrice(savedCost) }} ₽
      </p>
    </div>
  </div>
</template>
