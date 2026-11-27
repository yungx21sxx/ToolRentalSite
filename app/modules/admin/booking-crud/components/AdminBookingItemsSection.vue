<script lang="ts" setup>
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import { formatPrice } from '~/common/utils/prices'
import { useAdminBookingFormStore } from '../stores/booking-form'

const bookingFormStore = useAdminBookingFormStore()
const {
  isSelfPickup,
  extraServices,
  state
} = storeToRefs(bookingFormStore)

const extraServiceItems = computed(() => {
  return extraServices.value.map(service => ({
    id: service.id,
    label: `${service.name} — ${formatPrice(service.price)} ₽`
  }))
})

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
        Состав
      </h3>
      <p class="text-sm text-muted">
        Товары и дополнительные услуги.
      </p>
    </div>

    <div class="mt-5">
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
            Из списка или новая услуга.
          </p>
        </div>

        <UButton
          type="button"
          color="neutral"
          variant="soft"
          icon="i-lucide-plus"
          @click="bookingFormStore.addNewExtraService()"
        >
          Добавить услугу
        </UButton>
      </div>

      <UFormField
        name="extraServiceIds"
        label="Уже созданные"
      >
        <USelectMenu
          v-model="state.extraServiceIds"
          :items="extraServiceItems"
          value-key="id"
          label-key="label"
          multiple
          placeholder="Выберите услуги"
          class="w-full"
        />
      </UFormField>

      <div
        v-if="!state.newExtraServices.length"
        class="rounded-2xl border border-dashed border-default p-5 text-sm text-muted"
      >
        Новые доп. услуги пока не добавлены.
      </div>

      <div
        v-else
        class="space-y-3"
      >
        <div
          v-for="(service, index) in state.newExtraServices"
          :key="`extra-service-${index}`"
          class="rounded-2xl p-4 sm:border sm:border-default"
        >
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto] lg:items-end">
            <UFormField
              :name="`newExtraServices.${index}.name`"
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
              :name="`newExtraServices.${index}.price`"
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
              @click="bookingFormStore.removeNewExtraService(index)"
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
