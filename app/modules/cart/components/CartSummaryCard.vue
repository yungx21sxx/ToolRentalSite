<script lang="ts" setup>
import type { RentalPoint } from '#shared/types/client/response/categories-init.response'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { CartResponseSummary } from '#shared/types/client/response/cart.response'
import type { ShopCartResponseSummary } from '#shared/types/client/response/shop-cart.response'

import { computed } from 'vue'
import { formatPrice } from '~/common/utils/prices'
import { useNotificationStore } from '~/common/notifications/useNotifications'

const props = defineProps<{
  mode?: 'rent' | 'sale'
  orderType?: OrderType
  summary: CartResponseSummary | ShopCartResponseSummary
  selectedRentalPoint?: RentalPoint | null
  canCheckout: boolean
  hasPointMismatch?: boolean
  hasHardPointBlock?: boolean
}>()

const notifications = useNotificationStore()

const isSale = computed(() => props.mode === 'sale')
const isSelfPickup = computed(() => {
  return (props.orderType ?? 'self-pickup') === 'self-pickup'
})
const rentSummary = computed(() => isSale.value ? null : props.summary as CartResponseSummary)

const orderTypeLabel = computed(() => {
  return isSelfPickup.value ? 'Самовывоз' : 'Доставка'
})

const checkoutTo = computed(() => isSale.value ? '/shop/checkout' : '/checkout')

function onCheckoutClick() {
  if (!isSale.value && props.hasPointMismatch) {
    notifications.warning(
      'Товары недоступны в выбранном пункте',
      'Часть товаров нет в данном пункте выдачи, но вы можете забрать их в разных пунктах.'
    )
  }
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
    <div class="space-y-4">
      <div class="space-y-1">
        <h2 class="text-xl font-semibold text-highlighted">
          Сводка заказа
        </h2>
        <p class="text-sm text-muted">
          {{ isSale ? 'Проверьте количество и сумму перед оформлением.' : 'Проверьте даты, точку проката и количество перед оформлением.' }}
        </p>
      </div>

      <div class="space-y-3 rounded-2xl border border-default bg-neutral-50 p-4 text-sm">
        <div
          v-if="!isSale"
          class="flex items-center justify-between gap-3"
        >
          <span class="text-muted">Тип заказа</span>
          <span class="font-medium text-highlighted">{{ orderTypeLabel }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">Товаров</span>
          <span class="font-medium text-highlighted">{{ summary.totalAmount }}</span>
        </div>

        <div
          v-if="rentSummary"
          class="flex items-center justify-between gap-3"
        >
          <span class="text-muted">Суток аренды</span>
          <span class="font-medium text-highlighted">{{ rentSummary.rentalDays }}</span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span class="text-muted">{{ isSale ? 'Сумма' : 'Аренда' }}</span>
          <span class="font-medium text-highlighted">{{ formatPrice(summary.totalPrice) }} руб</span>
        </div>

        <div
          v-if="rentSummary"
          class="flex items-center justify-between gap-3"
        >
          <span class="text-muted">Залог</span>
          <span class="font-medium text-highlighted">{{ formatPrice(rentSummary.totalDeposit) }} руб</span>
        </div>
      </div>

      <div
        v-if="!isSale"
        class="rounded-2xl border border-default bg-neutral-50 p-4"
      >
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          {{ isSelfPickup ? 'Пункт проката' : 'Тип получения' }}
        </p>

        <div
          v-if="isSelfPickup && selectedRentalPoint"
          class="mt-2 space-y-1"
        >
          <p class="font-medium text-highlighted">
            {{ selectedRentalPoint.label }}
          </p>
          <p class="text-sm text-muted">
            {{ selectedRentalPoint.address }}
          </p>
        </div>

        <p
          v-else-if="isSelfPickup"
          class="mt-2 text-sm text-muted"
        >
          Выберите удобную точку получения заказа.
        </p>

        <p
          v-else
          class="mt-2 text-sm text-muted"
        >
          Для доставки пункт проката не требуется.
        </p>
      </div>

      <UButton
        :to="checkoutTo"
        color="primary"
        size="lg"
        icon="i-lucide-receipt-text"
        class="w-full justify-center rounded-2xl"
        :disabled="!canCheckout"
        @click="onCheckoutClick"
      >
        Оформить заказ
      </UButton>
      <UAlert
        v-if="!isSale && isSelfPickup && !selectedRentalPoint"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Вы не выбрали точку проката!"
        description="Пожалуйста, выберите точку проката."
      />

      <UAlert
        v-if="!isSale && hasHardPointBlock && (isSelfPickup ? selectedRentalPoint : true)"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Товары недоступны в выбранном пункте"
        :description="isSelfPickup ? 'Выберите другой пункт выдачи или измените состав корзины.' : 'Пожалуйста, измените даты аренды.'"
      />

      <UAlert
        v-if="!isSale && !hasHardPointBlock && !canCheckout && (isSelfPickup ? selectedRentalPoint : true)"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Не хватает данных для оформления"
        description="Выберите даты аренды."
      />

      <UAlert
        v-if="isSale && !canCheckout"
        class="mt-4"
        variant="subtle"
        icon="i-lucide-circle-alert"
        title="Некоторые товары недоступны!"
        description="Уменьшите количество или удалите товар из корзины."
      />

      <p class="text-xs text-muted">
        {{ isSale ? 'Количество не может быть больше остатка.' : 'Можно указать любое количество. Наличие и условия аренды подтвердим после получения заявки.' }}
      </p>
    </div>
  </div>
</template>
