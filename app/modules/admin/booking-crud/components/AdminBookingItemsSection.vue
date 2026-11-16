<script lang="ts" setup>
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { storeToRefs } from 'pinia'
import { ref } from 'vue'

import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import DeliveryQuoteField from '~/common/ui/delivery/DeliveryQuoteField.vue'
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

function addExtraService() {
  bookingFormStore.addExtraService()
}

function removeExtraService(index: number) {
  bookingFormStore.removeExtraService(index)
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
      <DeliveryQuoteField
        v-else
        v-model="state.deliveryQuote"
        v-model:address-draft="state.deliveryAddressDraft"
        variant="admin"
        name="deliveryAddress"
        required
        :saved-address="state.deliveryAddress"
        :saved-cost="state.deliveryCost"
      />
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

    <div class="mt-6 space-y-4">
      <div class="flex items-center justify-between gap-4">
        <div class="space-y-1">
          <h4 class="text-base font-semibold text-highlighted">
            Доп. услуги
          </h4>
          <p class="text-sm text-muted">
            Простые услуги, которые входят в бронь. Укажите название и стоимость.
          </p>
        </div>

        <UButton
          type="button"
          color="neutral"
          variant="soft"
          icon="i-lucide-plus"
          @click="addExtraService"
        >
          Добавить услугу
        </UButton>
      </div>

      <div
        v-if="!state.extraServices.length"
        class="rounded-2xl border border-dashed border-default p-5 text-sm text-muted"
      >
        Доп. услуги пока не добавлены.
      </div>

      <div
        v-else
        class="space-y-3"
      >
        <div
          v-for="(service, index) in state.extraServices"
          :key="`extra-service-${index}`"
          class="rounded-2xl border border-default p-4"
        >
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto] lg:items-end">
            <UFormField
              :name="`extraServices.${index}.name`"
              label="Название услуги"
            >
              <UInput
                v-model="service.name"
                size="lg"
                class="w-full"
                placeholder="Например, монтаж, расходники, выезд"
              />
            </UFormField>

            <UFormField
              :name="`extraServices.${index}.price`"
              label="Стоимость"
            >
              <UInputNumber
                v-model="service.price"
                :min="0"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UButton
              type="button"
              color="error"
              variant="ghost"
              icon="i-lucide-trash-2"
              @click="removeExtraService(index)"
            >
              Удалить
            </UButton>
          </div>
        </div>
      </div>
    </div>

    <ProductSearchModal
      v-model:open="isProductSearchOpen"
      :rental-point-id="isSelfPickup ? (state.pickupPointId || null) : null"
      @select="handleProductSelect"
    />
  </div>
</template>
