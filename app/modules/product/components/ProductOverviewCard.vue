<script lang="ts" setup>
import type { ProductResponse } from '#shared/types/client/response/product.response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { useProductStore } from '~/modules/product/stores/product'

const props = defineProps<{
  product: ProductResponse
}>()

const productStore = useProductStore()
const { bookingQuery } = storeToRefs(productStore)
const isDatePickerOpen = ref(false)

const selectedDates = computed({
  get() {
    return {
      startDate: bookingQuery.value.startDate ? new Date(bookingQuery.value.startDate) : null,
      endDate: bookingQuery.value.endDate ? new Date(bookingQuery.value.endDate) : null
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
  return Boolean(bookingQuery.value.startDate || bookingQuery.value.endDate)
})

const hasCompleteDateRange = computed(() => {
  return Boolean(bookingQuery.value.startDate && bookingQuery.value.endDate)
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate,
    emptyLabel: 'Даты аренды не выбраны',
    month: 'long'
  })
})

const orderTypeLabel = computed(() => {
  return bookingQuery.value.orderType === 'delivery' ? 'Доставка' : 'Самовывоз'
})

const rentalDaysLabel = computed(() => {
  const days = props.product.rentalDays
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

const totalPriceLabel = computed(() => {
  return hasCompleteDateRange.value ? `${formatPrice(props.product.totalPrice)} руб` : 'Выберите даты'
})

const totalPriceDescription = computed(() => {
  return hasCompleteDateRange.value
    ? `Расчет за ${rentalDaysLabel.value}`
    : 'После выбора периода покажем итоговую стоимость аренды'
})

function clearSelectedDates() {
  productStore.setBookingQuery({
    startDate: null,
    endDate: null
  })
}
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-5 sm:p-6">
    <div class="flex flex-col gap-2 border-b border-default pb-4">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ product.name }}
      </h1>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span
          class="inline-flex items-center gap-2"
          :class="product.isAvailable ? 'text-[#76b82a]' : 'text-error'"
        >
          <span class="size-2 rounded-full bg-current" />
          <span class="font-medium">
            {{ product.isAvailable ? 'В наличии' : 'Нет в наличии' }}
          </span>
        </span>

        <span class="text-muted">
          Артикул: {{ product.SKU }}
        </span>
      </div>
    </div>

    <div class="mt-5 space-y-4">
      <div class="">
        <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div class="space-y-3">
            <div class="flex flex-wrap gap-2">
              <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
                {{ product.subCategory.category.name }}
              </span>
              <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
                {{ product.subCategory.name }}
              </span>
              <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
                {{ orderTypeLabel }}
              </span>
            </div>

            <div class="space-y-1">
              <p class="text-xs mt-4 font-medium uppercase tracking-wide text-muted">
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
        <div class="flex gap-2 mt-4">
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

      <div class="overflow-hidden rounded-2xl border border-default/80 bg-neutral-50/70">
        <div class="grid divide-default/80 sm:grid-cols-2 sm:divide-x xl:grid-cols-4">
          <div class="p-4 sm:p-5">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Цена за сутки
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ formatPrice(product.dailyPrice) }} руб
            </p>
          </div>

          <div class="border-t border-default/80 p-4 sm:border-t-0 sm:p-5">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Залог
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ formatPrice(product.deposit) }} руб
            </p>
          </div>

          <div class="border-t border-default/80 p-4 sm:p-5 xl:border-t-0">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Срок аренды
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ hasCompleteDateRange ? rentalDaysLabel : 'Не выбран' }}
            </p>
            <p class="mt-2 text-sm text-muted">
              {{ hasCompleteDateRange ? 'Период уже учтен в расчете' : 'Станет доступен после выбора дат' }}
            </p>
          </div>

          <div class="border-t border-default/80 bg-primary/5 p-4 sm:p-5 xl:border-t-0">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Итого
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ totalPriceLabel }}
            </p>
            <p class="mt-2 text-sm text-muted">
              {{ totalPriceDescription }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="product.rentalPoints.length"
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
            {{ rentalPoint.address }}
          </p>
        </div>
      </div>
    </div>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>
</template>
