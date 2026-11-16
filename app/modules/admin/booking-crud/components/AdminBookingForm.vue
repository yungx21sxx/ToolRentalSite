<script lang="ts" setup>
/* eslint-disable perfectionist/sort-imports */
import { createError, navigateTo } from '#app'
import { BookingStatus } from '#shared/enums/bookings'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { bookingStatusMap } from '~/common/orders/status'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatPrice } from '~/common/utils/prices'
import {
  calculateBookingSaleDiscountValue,
  calculateBookingSaleTotalCost,
  normalizeBookingMoney,
  payableFromDiscountAmount,
  salePercentFromDiscountAmount
} from '#shared/utils/booking-pricing'
import { deleteAdminBookingRequest } from '../api/booking-crud.api'
import { useBookingForm } from '../composables/useBookingForm'
import { useAdminBookingFormStore } from '../stores/booking-form'
import { validateAdminBookingForm } from '../validation/booking-form'
import AdminBookingCustomerSection from './AdminBookingCustomerSection.vue'
import AdminBookingDateTimeField from './AdminBookingDateTimeField.vue'
import AdminBookingItemsSection from './AdminBookingItemsSection.vue'

const props = defineProps<{
  mode: 'create' | 'edit'
  bookingId?: string
}>()

if (props.mode === 'edit' && !props.bookingId) {
  throw createError({
    statusCode: 400,
    statusMessage: 'Не указан идентификатор брони для редактирования.'
  })
}

const bookingFormStore = useAdminBookingFormStore()

const { state } = storeToRefs(bookingFormStore)

const bookingStatusOptions = Object.values(BookingStatus).map(value => ({
  label: bookingStatusMap[value].label,
  value
}))

async function onDeleteBooking() {
  await deleteAdminBookingRequest(props.bookingId as string)
  navigateTo('/admin/bookings')
}

const submitDeleteBookingOptions = {
  title: 'Удаление брони',
  subtitle: 'Вы уверены, что хотите удалить эту бронь?',
  confirmText: 'Удалить',
  cancelText: 'Отмена',
  onConfirm: onDeleteBooking
}

const deleteConfirmModal = ref(false)
const formRoot = ref<{ $el?: Element } | null>(null)
const discountMode = ref<'percent' | 'amount'>('percent')
const discountAmount = ref(0)

function syncDiscountFromSavedTotals() {
  const total = normalizeBookingMoney(state.value.totalCost)
  const payable = normalizeBookingMoney(state.value.saleTotalCost)
  const discount = Math.max(0, total - payable)
  const percentDiscount = calculateBookingSaleDiscountValue(total, state.value.saleAmount)

  discountAmount.value = discount
  discountMode.value = discount > 0 && discount !== percentDiscount ? 'amount' : 'percent'
}

function applyDiscount(totalCost: number) {
  const total = normalizeBookingMoney(totalCost)

  if (discountMode.value === 'percent') {
    const percent = Math.min(100, normalizeBookingMoney(state.value.saleAmount))
    state.value.saleAmount = percent
    state.value.saleTotalCost = calculateBookingSaleTotalCost(total, percent)
    discountAmount.value = calculateBookingSaleDiscountValue(total, percent)
    return
  }

  const discount = Math.min(total, normalizeBookingMoney(discountAmount.value))
  discountAmount.value = discount
  state.value.saleTotalCost = payableFromDiscountAmount(total, discount)
  state.value.saleAmount = salePercentFromDiscountAmount(total, discount)
}

function setDiscountMode(mode: 'percent' | 'amount') {
  if (discountMode.value === mode) {
    return
  }

  const total = normalizeBookingMoney(state.value.totalCost)

  if (mode === 'amount') {
    discountAmount.value = calculateBookingSaleDiscountValue(total, state.value.saleAmount)
  } else {
    state.value.saleAmount = salePercentFromDiscountAmount(total, discountAmount.value)
  }

  discountMode.value = mode
  applyDiscount(total)
}

function onTotalCostChange(value: number) {
  state.value.totalCost = normalizeBookingMoney(value)
  applyDiscount(state.value.totalCost)
}

function onDiscountPercentChange(value: number) {
  state.value.saleAmount = Math.min(100, normalizeBookingMoney(value))
  applyDiscount(state.value.totalCost)
}

function onDiscountAmountChange(value: number) {
  discountAmount.value = normalizeBookingMoney(value)
  applyDiscount(state.value.totalCost)
}

const isEditMode = computed(() => props.mode === 'edit')
const {
  isLoading,
  isInitialized,
  submitError,
  isSubmitting,
  initializeForm,
  submit
} = useBookingForm({
  bookingFormStore,
  isEditMode: () => isEditMode.value,
  bookingId: () => props.bookingId
})
const pageTitle = computed(() => {
  return isEditMode.value ? 'Редактирование брони' : 'Создание брони'
})
const pageDescription = computed(() => {
  return isEditMode.value
    ? 'Обновите даты, состав брони, суммы и данные клиента.'
    : 'Найдите клиента или создайте нового и добавьте товары через поиск.'
})
const submitLabel = computed(() => {
  return isEditMode.value ? 'Сохранить изменения' : 'Создать бронь'
})
const totalItemsCount = computed(() => {
  return state.value.items.reduce((total, item) => total + (Number(item.quantity) || 0), 0)
})
const suggestedPricing = computed(() => {
  return bookingFormStore.calculateSuggestedPricing()
})
const saleDiscountValue = computed(() => {
  return Math.max(0, normalizeBookingMoney(state.value.totalCost) - normalizeBookingMoney(state.value.saleTotalCost))
})

function padDatePart(value: number) {
  return String(value).padStart(2, '0')
}

function formatLocalDateTime(date: Date) {
  const offsetInMinutes = date.getTimezoneOffset()
  const sign = offsetInMinutes <= 0 ? '+' : '-'
  const absoluteOffset = Math.abs(offsetInMinutes)

  return [
    `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`,
    `T${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}:${padDatePart(date.getSeconds())}`,
    `${sign}${padDatePart(Math.floor(absoluteOffset / 60))}:${padDatePart(absoluteOffset % 60)}`
  ].join('')
}

function syncEndDateTimeFromStartDate(startDateValue: string) {
  if (!startDateValue.trim() || !state.value.endDate.trim()) {
    return
  }

  const startDate = new Date(startDateValue)
  const endDate = new Date(state.value.endDate)

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return
  }

  const nextEndDate = new Date(endDate)

  nextEndDate.setHours(
    startDate.getHours(),
    startDate.getMinutes(),
    startDate.getSeconds(),
    startDate.getMilliseconds()
  )

  const nextEndDateValue = formatLocalDateTime(nextEndDate)

  if (nextEndDateValue !== state.value.endDate) {
    state.value.endDate = nextEndDateValue
  }
}

watch(
  () => [props.mode, props.bookingId] as const,
  async ([nextMode, nextBookingId], [prevMode, prevBookingId]) => {
    if (nextMode === prevMode && nextBookingId === prevBookingId) {
      return
    }

    await initializeForm()
    syncDiscountFromSavedTotals()
  }
)

watch(
  suggestedPricing,
  (pricing) => {
    if (!isInitialized.value) {
      return
    }

    state.value.totalCost = pricing.totalCost
    state.value.deposit = pricing.deposit
    applyDiscount(pricing.totalCost)
  },
  {
    deep: true
  }
)

watch(
  () => state.value.startDate,
  (startDateValue) => {
    syncEndDateTimeFromStartDate(startDateValue)
  }
)

onBeforeUnmount(() => {
  bookingFormStore.clear()
})

function scrollPageToTop() {
  nextTick(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth'
    const formElement = formRoot.value?.$el
    let parent = formElement instanceof HTMLElement ? formElement.parentElement : null

    while (parent) {
      const { overflowY } = getComputedStyle(parent)

      if (/(auto|scroll)/.test(overflowY)) {
        parent.scrollTo({ top: 0, behavior })
        return
      }

      parent = parent.parentElement
    }

    window.scrollTo({ top: 0, behavior })
  })
}

await initializeForm()
syncDiscountFromSavedTotals()
</script>

<template>
  <UForm
    ref="formRoot"
    :state="state"
    :validate="validateAdminBookingForm"
    class="space-y-6"
    @submit="submit"
    @error="scrollPageToTop"
  >
    <div class="space-y-2">
      <UButton
        to="/admin/bookings"
        icon="i-lucide-arrow-left"
        variant="ghost"
      >
        Назад
      </UButton>
      <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ pageTitle }}
      </h2>
      <p class="text-sm text-muted">
        {{ pageDescription }}
      </p>
      <UButton
        v-if="isEditMode"
        size="lg"
        color="primary"
        variant="soft"
        icon="i-lucide-trash"
        @click="deleteConfirmModal = true"
      >
        Удалить бронь
      </UButton>
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="space-y-4"
    >
      <div class="h-32 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-72 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-80 animate-pulse rounded-3xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          <AdminBookingDateTimeField
            v-model="state.startDate"
            label="Дата начала"
            name="startDate"
            required
          />

          <AdminBookingDateTimeField
            v-model="state.endDate"
            label="Дата окончания"
            name="endDate"
            required
            :time-source-value="state.startDate"
          />

          <AdminBookingDateTimeField
            v-model="state.closeDate"
            label="Дата закрытия"
            name="closeDate"
            description="Необязательно. Обычно заполняется при завершении аренды."
            clearable
          />

          <UFormField
            label="Статус"
            name="status"
          >
            <USelect
              v-model="state.status"
              :items="bookingStatusOptions"
              value-key="value"
              label-key="label"
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <AdminBookingCustomerSection />

      <AdminBookingItemsSection />

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="grid gap-4 md:grid-cols-3">
          <div class="rounded-2xl border border-default bg-elevated/40 p-4">
            <p class="text-sm text-muted">
              Позиций в брони
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ state.items.length }}
            </p>
          </div>

          <div class="rounded-2xl border border-default bg-elevated/40 p-4">
            <p class="text-sm text-muted">
              Всего единиц товара
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ totalItemsCount }}
            </p>
          </div>

          <div class="rounded-2xl border border-default bg-elevated/40 p-4">
            <p class="text-sm text-muted">
              Итого
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ formatPrice(state.saleTotalCost) }} ₽
            </p>
            <p class="mt-1 text-sm text-muted">
              Сумма: {{ formatPrice(state.totalCost) }} ₽
            </p>
            <p
              v-if="saleDiscountValue > 0"
              class="mt-1 text-sm text-muted"
            >
              Скидка: {{ formatPrice(saleDiscountValue) }} ₽
              <span v-if="state.saleAmount > 0">({{ state.saleAmount }}%)</span>
            </p>
            <p class="mt-1 text-sm text-muted">
              Залог: {{ formatPrice(state.deposit) }} ₽
            </p>
          </div>
        </div>

        <p class="mt-4 text-sm text-muted">
          Сумма подставляется по товарам. Ниже можно указать скидку процентом или суммой. Итог пересчитается сам. Залог от скидки не зависит.
        </p>

        <div class="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <UFormField
            label="Сумма"
            name="totalCost"
            description="Стоимость брони до скидки."
          >
            <UInputNumber
              :model-value="state.totalCost"
              :min="0"
              size="lg"
              class="w-full"
              @update:model-value="onTotalCostChange"
            />
          </UFormField>

          <div class="space-y-3">
            <p class="text-sm font-medium text-highlighted">
              Скидка
            </p>
            <div
              class="grid grid-cols-2 gap-1 rounded-2xl bg-elevated p-1"
              role="group"
              aria-label="Как указать скидку"
            >
              <UButton
                type="button"
                color="neutral"
                :variant="discountMode === 'percent' ? 'solid' : 'ghost'"
                class="justify-center"
                @click="setDiscountMode('percent')"
              >
                Процент
              </UButton>
              <UButton
                type="button"
                color="neutral"
                :variant="discountMode === 'amount' ? 'solid' : 'ghost'"
                class="justify-center"
                @click="setDiscountMode('amount')"
              >
                Сумма
              </UButton>
            </div>
            <UFormField
              v-if="discountMode === 'percent'"
              label="Процент скидки"
              name="saleAmount"
            >
              <UInputNumber
                :model-value="state.saleAmount"
                :min="0"
                :max="100"
                size="lg"
                class="w-full"
                @update:model-value="onDiscountPercentChange"
              />
            </UFormField>
            <UFormField
              v-else
              label="Сумма скидки, ₽"
              name="saleTotalCost"
            >
              <UInputNumber
                :model-value="discountAmount"
                :min="0"
                :max="state.totalCost"
                size="lg"
                class="w-full"
                @update:model-value="onDiscountAmountChange"
              />
            </UFormField>
            <p class="text-sm text-muted">
              Итого: {{ formatPrice(state.saleTotalCost) }} ₽
            </p>
          </div>

          <UFormField
            label="Залог"
            name="deposit"
            class="flex-1"
            description="Подставляется автоматически по датам, выбранным товарам и их количеству. При необходимости сумму можно скорректировать вручную."
          >
            <UInputNumber
              v-model="state.deposit"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <UAlert
        v-if="submitError"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="submitError"
      />

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <UButton
          to="/admin/bookings"
          color="neutral"
          variant="ghost"
        >
          Отмена
        </UButton>

        <UButton
          type="submit"
          color="primary"
          :loading="isSubmitting"
          :disabled="isLoading"
        >
          {{ submitLabel }}
        </UButton>
      </div>
    </template>

    <ConfirmOperationModal
      v-model:open="deleteConfirmModal"
      :operation="submitDeleteBookingOptions"
    />
  </UForm>
</template>
