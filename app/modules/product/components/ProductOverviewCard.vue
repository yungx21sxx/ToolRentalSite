<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { useSiteStore } from '~/common/stores/site'
import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { useProductStore } from '~/modules/product/stores/product'

const productStore = useProductStore()
const { mode } = storeToRefs(useSiteStore())
const { bookingQuery, item } = storeToRefs(productStore)
const isDatePickerOpen = ref(false)

const rentProduct = computed(() => {
  const value = item.value

  if (mode.value !== 'rent' || !value || !('deposit' in value)) {
    return null
  }

  return value
})

const saleProduct = computed(() => {
  const value = item.value

  if (mode.value !== 'sale' || !value || !('rentStock' in value)) {
    return null
  }

  return value
})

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

const canBuy = computed(() => {
  return Boolean(rentProduct.value?.forSale)
})

const rentalDaysLabel = computed(() => {
  const days = rentProduct.value?.rentalDays ?? 0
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
  <div
    v-if="rentProduct"
    class="rounded-2xl border border-default bg-default p-5 sm:p-6"
  >
    <div class="flex flex-col gap-2 border-b border-default pb-4">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ rentProduct.name }}
      </h1>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span
          v-if="rentProduct.forRent"
          class="inline-flex items-center gap-2"
          :class="rentProduct.isAvailable ? 'text-[#76b82a]' : 'text-error'"
        >
          <span class="size-2 rounded-full bg-current" />
          <span class="font-medium">
            {{ rentProduct.isAvailable ? 'В наличии' : 'Нет в наличии' }}
          </span>
        </span>

        <span class="text-muted">
          Артикул: {{ rentProduct.SKU }}
        </span>
      </div>
    </div>

    <div class="mt-5 flex flex-wrap gap-2">
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ rentProduct.subCategory.category.name }}
      </span>
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ rentProduct.subCategory.name }}
      </span>
      <span
        v-if="rentProduct.forRent"
        class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted"
      >
        {{ orderTypeLabel }}
      </span>
    </div>

    <div
      v-if="rentProduct.forRent"
      class="mt-5 space-y-4"
    >
      <div class="">
        <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div class="space-y-3">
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
    </div>

    <div
      v-if="rentProduct.forRent && rentProduct.rentalPoints.length"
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
          v-for="rentalPoint in rentProduct.rentalPoints"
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
      v-if="rentProduct.forRent && canBuy"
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
                {{ formatPrice(rentProduct.salePrice) }}
                <span class="text-sm font-medium text-muted">руб</span>
              </p>
            </div>
          </div>

          <p class="flex items-center gap-2 text-sm text-muted">
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="rentProduct.saleStock > 0 ? 'bg-[#76b82a]' : 'bg-error'"
            />
            <span class="whitespace-nowrap">
              {{ rentProduct.saleStock > 0 ? `В наличии, ${rentProduct.saleStock} шт.` : 'Нет в наличии' }}
            </span>
          </p>

          <div
            v-if="rentProduct.rentalPoints.length"
            class="space-y-1.5"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Где купить
            </p>
            <ul class="space-y-1">
              <li
                v-for="rentalPoint in rentProduct.rentalPoints"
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
          size="lg"
          icon="i-lucide-arrow-up-right"
          class="w-full shrink-0 justify-center rounded-2xl sm:w-auto"
          :to="`/shop/product/${rentProduct.id}`"
        >
          Купить
        </UButton>
      </div>
    </div>

    <DatePickerModal
      v-if="rentProduct.forRent"
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>

  <div
    v-else-if="saleProduct"
    class="rounded-2xl border border-default bg-default p-5 sm:p-6"
  >
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ saleProduct.name }}
      </h1>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span
          v-if="saleProduct.forSale"
          class="inline-flex items-center gap-2"
          :class="saleProduct.isAvailable ? 'text-[#76b82a]' : 'text-error'"
        >
          <span class="size-2 rounded-full bg-current" />
          <span class="font-medium">
            {{ saleProduct.isAvailable ? 'В наличии' : 'Нет в наличии' }}
          </span>
        </span>

        <span class="text-muted">
          Артикул: {{ saleProduct.SKU }}
        </span>
      </div>
    </div>

    <div class="mt-5 flex flex-wrap gap-2">
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ saleProduct.subCategory.category.name }}
      </span>
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ saleProduct.subCategory.name }}
      </span>
    </div>

    <div
      v-if="saleProduct.forSale && saleProduct.salePoints.length"
      class="mt-5 border-t border-default pt-5"
    >
      <div class="space-y-2">
        <h2 class="text-base font-semibold text-highlighted">
          Где купить
        </h2>
        <p class="text-sm text-muted">
          Остаток продажи по пунктам выдачи.
        </p>
      </div>

      <div class="mt-4 grid gap-3">
        <div
          v-for="rentalPoint in saleProduct.salePoints"
          :key="rentalPoint.rentalPointId"
          class="flex items-center justify-between gap-4 rounded-2xl border border-default bg-neutral-50 p-4"
        >
          <p class="text-sm font-medium leading-6 text-highlighted">
            {{ rentalPoint.label }}
          </p>
          <p class="shrink-0 text-sm font-semibold text-highlighted">
            {{ rentalPoint.stockQuantity }} шт.
          </p>
        </div>
      </div>
    </div>

    <div
      v-if="saleProduct.forSale && saleProduct.forRent"
      class="mt-5 border-t border-default pt-5"
    >
      <div class="flex flex-col gap-4 rounded-2xl bg-primary/5 p-4 ring-1 ring-primary/15 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div class="min-w-0 space-y-3">
          <div class="flex items-center gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                name="i-lucide-calendar-days"
                class="size-5"
              />
            </span>
            <div class="min-w-0">
              <p class="text-xs font-medium uppercase tracking-wide text-primary">
                Можно взять в аренду
              </p>
              <p class="mt-1 text-2xl font-semibold leading-none text-highlighted">
                {{ formatPrice(saleProduct.dailyPrice) }}
                <span class="text-sm font-medium text-muted">руб/сут</span>
              </p>
            </div>
          </div>

          <p class="flex items-center gap-2 text-sm text-muted">
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="saleProduct.rentStock > 0 ? 'bg-[#76b82a]' : 'bg-error'"
            />
            <span class="whitespace-nowrap">
              {{ saleProduct.rentStock > 0 ? `В наличии, ${saleProduct.rentStock} шт.` : 'Нет в наличии' }}
            </span>
          </p>

          <div
            v-if="saleProduct.rentalPoints.length"
            class="space-y-1.5"
          >
            <p class="text-xs font-medium uppercase tracking-wide text-muted">
              Где взять
            </p>
            <ul class="space-y-1">
              <li
                v-for="rentalPoint in saleProduct.rentalPoints"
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
          size="lg"
          icon="i-lucide-arrow-up-right"
          class="w-full shrink-0 justify-center rounded-2xl sm:w-auto"
          :to="`/product/${saleProduct.id}`"
        >
          В аренду
        </UButton>
      </div>
    </div>
  </div>
</template>
