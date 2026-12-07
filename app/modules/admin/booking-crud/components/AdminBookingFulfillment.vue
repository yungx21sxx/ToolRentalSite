<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'

import DeliveryQuoteField from '~/common/ui/delivery/DeliveryQuoteField.vue'
import { useAdminBookingFormStore } from '../stores/booking-form'

const bookingFormStore = useAdminBookingFormStore()
const {
  isSelfPickup,
  rentalPoints,
  state
} = storeToRefs(bookingFormStore)

const orderTypeOptions: Array<{ label: string, value: OrderType }> = [
  {
    label: 'Самовывоз',
    value: 'self-pickup'
  },
  {
    label: 'Доставка',
    value: 'delivery'
  }
]
</script>

<template>
  <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
    <h3 class="text-lg font-semibold tracking-tight text-highlighted">
      Выдача
    </h3>
    <p class="mt-1.5 text-sm leading-relaxed text-muted">
      Самовывоз из пункта или доставка по адресу.
    </p>

    <div class="mt-5 space-y-4">
      <UFormField
        label="Тип заказа"
        name="orderType"
        required
      >
        <div class="grid grid-cols-2 gap-2">
          <UButton
            v-for="option in orderTypeOptions"
            :key="option.value"
            color="primary"
            :variant="state.orderType === option.value ? 'solid' : 'outline'"
            size="md"
            class="justify-center rounded-2xl"
            @click="bookingFormStore.setOrderType(option.value)"
          >
            {{ option.label }}
          </UButton>
        </div>
      </UFormField>

      <UFormField
        v-if="isSelfPickup"
        label="Пункт выдачи"
        name="pickupPointId"
        required
      >
        <USelect
          v-model="state.pickupPointId"
          :items="rentalPoints"
          value-key="value"
          label-key="label"
          placeholder="Выберите пункт выдачи"
          size="md"
          class="w-full"
        />
      </UFormField>
      <DeliveryQuoteField
        v-else
        v-model="state.deliveryQuote"
        v-model:address-draft="state.deliveryAddressDraft"
        v-model:cost="state.deliveryCost"
        variant="admin"
        name="deliveryAddress"
        required
        :saved-address="state.deliveryAddress"
        :saved-cost="state.deliveryCost"
      />
    </div>
  </section>
</template>
