<script lang="ts" setup>
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'
import { ref } from 'vue'

import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import { formatPrice } from '~/common/utils/prices'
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

const isProductSearchOpen = ref(false)
const itemSelectionError = ref('')

function handleProductSelect(payload: Pick<
  AdminProductSearchItemResponse,
  'name'
  | 'SKU'
  | 'uuid'
  | 'dailyPrice'
  | 'deposit'
>) {
  itemSelectionError.value = ''

  const wasAdded = bookingFormStore.addProduct(payload)

  if (!wasAdded) {
    itemSelectionError.value = 'Этот товар уже добавлен в бронь.'
  }
}

function removeProduct(productId: string) {
  itemSelectionError.value = ''
  bookingFormStore.removeProduct(productId)
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
    <div class="space-y-2">
      <h3 class="text-lg font-semibold text-highlighted">
        Товары в брони
      </h3>
      <p class="text-sm text-muted">
        Добавляйте товары через поиск. Для самовывоза можно ограничить результаты конкретным пунктом проката.
      </p>
    </div>

    <div class="mt-6 space-y-4">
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
            size="lg"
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
          size="lg"
          class="w-full"
        />
      </UFormField>
    </div>

    <div class="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <div class="flex items-end">
        <UButton
          type="button"
          color="primary"
          variant="solid"
          icon="i-lucide-plus"
          class="w-full justify-center xl:w-auto"
          @click="isProductSearchOpen = true"
        >
          Добавить товар
        </UButton>
      </div>
    </div>

    <UAlert
      v-if="itemSelectionError"
      class="mt-4"
      color="warning"
      variant="soft"
      icon="i-lucide-circle-alert"
      :description="itemSelectionError"
    />

    <UFormField
      name="items"
      class="mt-5"
    >
      <div
        v-if="!state.items.length"
        class="rounded-2xl border border-dashed border-default p-5 text-sm text-muted"
      >
        Пока в бронь не добавлен ни один товар.
      </div>

      <div
        v-else
        class="space-y-3"
      >
        <div
          v-for="(item, index) in state.items"
          :key="item.productId"
          class="rounded-2xl border border-default p-4"
        >
          <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div class="min-w-0 space-y-1">
              <p class="font-medium text-highlighted">
                {{ item.productName }}
              </p>
              <p class="text-xs text-muted">
                Артикул: {{ item.productSKU }}
              </p>
              <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                <span>{{ formatPrice(item.dailyPrice) }} ₽/сут</span>
                <span>Залог: {{ formatPrice(item.deposit) }} ₽</span>
              </div>
            </div>

            <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
              <UFormField
                :name="`items.${index}.quantity`"
                label="Количество"
              >
                <UInputNumber
                  v-model="item.quantity"
                  :min="1"
                  :step="1"
                  size="lg"
                  class="w-full min-w-[140px]"
                />
              </UFormField>

              <UButton
                type="button"
                color="error"
                variant="ghost"
                icon="i-lucide-trash-2"
                @click="removeProduct(item.productId)"
              >
                Удалить
              </UButton>
            </div>
          </div>
        </div>
      </div>
    </UFormField>

    <ProductSearchModal
      v-model:open="isProductSearchOpen"
      :rental-point-id="isSelfPickup ? (state.pickupPointId || null) : null"
      @select="handleProductSelect"
    />
  </div>
</template>
