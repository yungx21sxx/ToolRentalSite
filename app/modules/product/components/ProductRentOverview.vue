<script lang="ts" setup>
import type { ProductResponse } from '#shared/types/client/response/product.response'

import { computed, ref } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { useProductStore } from '~/modules/product/stores/product'

const props = defineProps<{
  product: ProductResponse
  orderTypeLabel: string
}>()

const productStore = useProductStore()
const isDatePickerOpen = ref(false)

const selectedDates = computed({
  get() {
    return {
      startDate: productStore.bookingQuery.startDate ? new Date(productStore.bookingQuery.startDate) : null,
      endDate: productStore.bookingQuery.endDate ? new Date(productStore.bookingQuery.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    productStore.setBookingQuery({
      startDate: value.startDate ? value.startDate.toISOString() : null,
      endDate: value.endDate ? value.endDate.toISOString() : null
    })
  }
})

const hasSelectedDates = computed(() => {
  return Boolean(productStore.bookingQuery.startDate || productStore.bookingQuery.endDate)
})

const hasCompleteDateRange = computed(() => {
  return Boolean(productStore.bookingQuery.startDate && productStore.bookingQuery.endDate)
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate,
    emptyLabel: 'Даты аренды не выбраны',
    month: 'long'
  })
})

const canBuy = computed(() => {
  return Boolean(props.product.forSale)
})

const rentalDaysLabel = computed(() => {
  const days = props.product.rentalDays ?? 0
  const remainder10 = days % 10
  const remainder100 = days % 100

  if (remainder10 === 1 && remainder100 !== 11) {
    return `${days} сутки`
  }

  if (remainder10 >= 2 && remainder10 <= 4 && (remainder100 < 12 || remainder100 > 14)) {
    return `${days} суток`
  }

  return `${days} суток`
})

function clearSelectedDates() {
  productStore.setBookingQuery({
    startDate: null,
    endDate: null
  })
}
</script>

<template>
  <div>
    <div
      v-if="product.forRent"
      class="space-y-4"
    >
      <div>
        <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div class="space-y-3">
            <div class="space-y-1">
              <p class="mt-4 text-xs font-medium uppercase tracking-wide text-muted">
                Период аренды
              </p>
              <p class="text-lg font-semibold text-highlighted sm:text-xl">
                {{ formattedDates }}
              </p>
              <p class="text-sm text-mute">
                <template v-if="hasCompleteDateRange">
                  Итог рассчитывается за {{ rentalDaysLabel }}. Выбранный формат получения: {{ orderTypeLabel.toLowerCase() }}.
                </template>
                <template v-else>
                  Выберите даты, чтобы сразу увидеть итоговую стоимость аренды и уточнить доступность товара на нужный период.
                </template>
              </p>
            </div>
          </div>
        </div>
        <div class="mt-4 flex gap-2">
          <UButton
            color="primary"
            class="justify-center rounded-2xl"
            icon="i-lucide-calendar"
            @click="isDatePickerOpen = true"
          >
            {{ hasSelectedDates ? 'Изменить даты' : 'Выбрать даты' }}
          </UButton>

          <UButton
            v-if="hasSelectedDates"
            color="neutral"
            variant="outline"
            class="justify-center rounded-2xl"
            @click="clearSelectedDates"
          >
            Сбросить даты
          </UButton>
        </div>
      </div>
    </div>

    <div
      v-if="product.forRent && product.rentalPoints.length"
      class="mt-5 border-t border-default pt-5"
    >
      <div class="space-y-2">
        <h2 class="text-base font-semibold text-highlighted">
          Пункты проката
        </h2>

        <p class="text-sm text-muted">
          Выберите удобную точку получения из доступных пунктов проката.
        </p>
      </div>

      <div class="mt-4 grid gap-3">
        <div
          v-for="rentalPoint in product.rentalPoints"
          :key="rentalPoint.rentalPointId"
          class="flex items-start justify-between gap-4 rounded-2xl border border-default bg-neutral-50 p-4"
        >
          <p class="text-sm font-medium leading-6 text-highlighted">
            {{ rentalPoint.label }}
          </p>
        </div>
      </div>
    </div>

    <div
      v-if="product.forRent && canBuy"
      class="mt-5 border-t border-default pt-5"
    >
      <div class="flex flex-col gap-4 rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div class="min-w-0 space-y-3">
          <div class="flex items-center gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                name="i-lucide-shopping-bag"
                class="size-5"
              />
            </span>
            <div class="min-w-0">
              <p class="text-xs font-medium uppercase tracking-wide text-primary">
                Можно купить
              </p>
              <p class="mt-1 text-2xl font-semibold leading-none text-highlighted">
                {{ formatPrice(product.salePrice) }}
                <span class="text-sm font-medium text-muted">руб</span>
              </p>
            </div>
          </div>

          <p class="flex items-center gap-2 text-sm text-muted">
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="product.saleStock > 0 ? 'bg-[#76b82a]' : 'bg-error'"
            />
            <span class="whitespace-nowrap">
              {{ product.saleStock > 0 ? `В наличии, ${product.saleStock} шт.` : 'Нет в наличии' }}
            </span>
          </p>

          <div
            v-if="product.rentalPoints.length"
            class="space-y-1.5"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Где купить
            </p>
            <ul class="space-y-1">
              <li
                v-for="rentalPoint in product.rentalPoints"
                :key="rentalPoint.rentalPointId"
                class="flex items-start gap-2 text-sm text-muted"
              >
                <UIcon
                  name="i-lucide-map-pin"
                  class="mt-0.5 size-4 shrink-0 text-primary"
                />
                <span class="min-w-0 leading-5">{{ rentalPoint.label }}</span>
              </li>
            </ul>
          </div>
        </div>

        <UButton
          color="primary"
          size="md"
          icon="i-lucide-arrow-up-right"
          class="w-full shrink-0 justify-center rounded-2xl sm:w-auto"
          :to="`/shop/product/${product.id}`"
        >
          Купить
        </UButton>
      </div>
    </div>

    <DatePickerModal
      v-if="product.forRent"
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>
</template>
