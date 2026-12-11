<script lang="ts" setup>
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'
import type { AdminCartItem } from '~/common/admin/cart.store'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import AdminCartModal from '~/common/admin/AdminCartModal.vue'
import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import { formatPrice } from '~/common/utils/prices'
import { useAdminBookingFormStore } from '../stores/booking-form'

const props = defineProps<{
  limitQuantityToStock?: boolean
}>()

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
const isCartOpen = ref(false)
const itemSelectionError = ref('')

function handleProductSelect(payload: Pick<
  AdminProductSearchItemResponse,
  'name'
  | 'SKU'
  | 'uuid'
  | 'dailyPrice'
  | 'deposit'
  | 'photoURL'
  | 'availableQuantity'
>) {
  itemSelectionError.value = ''

  const wasAdded = bookingFormStore.addProduct(payload)

  if (!wasAdded) {
    itemSelectionError.value = 'Этот товар уже добавлен в бронь.'
  }
}

function handleCartSelect(item: AdminCartItem) {
  handleProductSelect({
    name: item.name,
    SKU: item.sku,
    uuid: item.productId,
    dailyPrice: item.dailyPrice,
    deposit: item.deposit,
    photoURL: item.photoUrl,
    availableQuantity: item.availableQuantity
  })
}

function removeProduct(productId: string) {
  itemSelectionError.value = ''
  bookingFormStore.removeProduct(productId)
}
</script>

<template>
  <div class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
    <div class="space-y-1.5">
      <h3 class="text-lg font-semibold tracking-tight text-highlighted">
        Состав
      </h3>
      <p class="text-sm leading-relaxed text-muted">
        Товары и дополнительные услуги.
      </p>
    </div>

    <div class="mt-5 flex flex-wrap gap-2">
      <UButton
        type="button"
        color="primary"
        variant="solid"
        icon="i-lucide-plus"
        class="justify-center"
        @click="isProductSearchOpen = true"
      >
        Добавить товар
      </UButton>
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        icon="i-lucide-shopping-cart"
        class="justify-center"
        @click="isCartOpen = true"
      >
        Из корзины
      </UButton>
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
        class="border-t border-dashed border-default pt-4 text-sm leading-relaxed text-muted md:rounded-2xl md:border md:border-dashed md:border-default md:p-5 md:pt-5"
      >
        Пока в бронь не добавлен ни один товар.
      </div>

      <div
        v-else
        class="divide-y divide-default md:space-y-3 md:divide-y-0"
      >
        <div
          v-for="(item, index) in state.items"
          :key="item.productId"
          class="py-4 first:pt-0 last:pb-0 md:rounded-2xl md:border md:border-default md:p-4 md:py-4"
        >
          <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div class="flex min-w-0 gap-3">
              <div class="size-16 shrink-0 overflow-hidden rounded-2xl bg-elevated">
                <img
                  v-if="item.productPhoto"
                  :src="item.productPhoto"
                  :alt="item.productName"
                  class="size-full object-contain"
                >
                <div
                  v-else
                  class="flex size-full items-center justify-center text-muted"
                >
                  <UIcon
                    name="i-lucide-package"
                    class="size-5"
                  />
                </div>
              </div>

              <div class="min-w-0 space-y-1">
                <p class="font-medium text-highlighted">
                  {{ item.productName }}
                </p>
                <p class="text-xs text-muted">
                  {{ item.productSKU }}
                </p>
                <p class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                  <span class="whitespace-nowrap">{{ formatPrice(item.dailyPrice) }} ₽/сут</span>
                  <span class="whitespace-nowrap">Залог {{ formatPrice(item.deposit) }} ₽</span>
                  <span class="whitespace-nowrap">Остаток {{ item.availableQuantity }} шт.</span>
                </p>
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
                  :max="props.limitQuantityToStock ? item.availableQuantity : undefined"
                  :step="1"
                  size="md"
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

    <div class="mt-6 space-y-4 border-t border-default pt-6">
      <div class="flex items-center justify-between gap-4">
        <div class="space-y-1.5">
          <h4 class="text-base font-semibold tracking-tight text-highlighted">
            Доп. услуги
          </h4>
          <p class="text-sm leading-relaxed text-muted">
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
        class="border-t border-dashed border-default pt-4 text-sm leading-relaxed text-muted md:rounded-2xl md:border md:border-dashed md:border-default md:p-5 md:pt-5"
      >
        Новые доп. услуги пока не добавлены.
      </div>

      <div
        v-else
        class="divide-y divide-default md:space-y-3 md:divide-y-0"
      >
        <div
          v-for="(service, index) in state.newExtraServices"
          :key="`extra-service-${index}`"
          class="py-4 first:pt-0 last:pb-0 md:rounded-2xl md:border md:border-default md:p-4 md:py-4"
        >
          <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto] lg:items-end">
            <UFormField
              :name="`newExtraServices.${index}.name`"
              label="Название услуги"
            >
              <UInput
                v-model="service.name"
                size="md"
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
                size="md"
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
    <AdminCartModal v-model:open="isCartOpen" pick @select="handleCartSelect" />
  </div>
</template>
