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
import type { AdminBookingFormState } from '../types/form'
import { validateAdminBookingForm } from '../validation/booking-form'
import AdminBookingCustomerSection from './AdminBookingCustomerSection.vue'
import AdminBookingDeposit from './AdminBookingDeposit.vue'
import AdminBookingDateTimeField from './AdminBookingDateTimeField.vue'
import AdminBookingFulfillment from './AdminBookingFulfillment.vue'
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
const hasOpenDeposit = ref(false)
const askDepositForInProgress = ref(false)
const askDepositReturn = ref(false)
const returnDepositOnClose = ref(false)
const depositCommentOnClose = ref<string | null | undefined>(undefined)

const bookingStatusOptions = computed(() => {
  return Object.values(BookingStatus)
    .filter((value) => {
      if (props.mode !== 'edit' && value === BookingStatus.SiteRequest) {
        return false
      }

      return true
    })
    .map(value => ({
      label: bookingStatusMap[value].label,
      value
    }))
})

const statusHint = computed(() => {
  if (state.value.status === BookingStatus.Closed) {
    if (returnDepositOnClose.value) {
      return 'При сохранении отметим, что залог возвращён клиенту.'
    }

    if (hasOpenDeposit.value) {
      return 'Бронь закроется, залог останется у вас.'
    }

    return 'Аренда будет закрыта.'
  }

  if (state.value.status === BookingStatus.InProgress) {
    return hasOpenDeposit.value
      ? 'Аренда уже в работе.'
      : 'При сохранении зафиксируем, что залог уже у вас.'
  }

  if (hasOpenDeposit.value) {
    return 'Залог принят. Бронь можно перевести в работу.'
  }

  return '«В работе» — только если залог уже принят. Это нужно подтвердить.'
})

function onStatusChange(value: BookingStatus) {
  if (
    value === BookingStatus.InProgress
    && state.value.status !== BookingStatus.InProgress
    && !hasOpenDeposit.value
  ) {
    window.setTimeout(() => {
      askDepositForInProgress.value = true
    }, 0)
    return
  }

  if (value !== BookingStatus.Closed) {
    returnDepositOnClose.value = false
    depositCommentOnClose.value = undefined
    state.value.status = value
    return
  }

  if (state.value.status === BookingStatus.Closed) {
    return
  }

  state.value.status = BookingStatus.Closed
  returnDepositOnClose.value = false
  window.setTimeout(() => {
    askDepositReturn.value = true
  }, 0)
}

function confirmInProgress() {
  state.value.status = BookingStatus.InProgress
}

function answerDepositReturn(returned: boolean, comment: string) {
  returnDepositOnClose.value = returned
  depositCommentOnClose.value = comment.trim() || null
  state.value.status = BookingStatus.Closed
}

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

function validateForm(formState: AdminBookingFormState) {
  return validateAdminBookingForm(formState, {
    limitQuantityToStock: props.mode === 'create'
  })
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
  bookingId: () => props.bookingId,
  returnDepositOnClose: () => returnDepositOnClose.value && state.value.status === BookingStatus.Closed,
  depositCommentOnClose: () => {
    if (state.value.status !== BookingStatus.Closed) {
      return undefined
    }

    return depositCommentOnClose.value
  }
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

let suggestedDepositSource = ''

watch(
  () => [props.mode, props.bookingId] as const,
  async ([nextMode, nextBookingId], [prevMode, prevBookingId]) => {
    if (nextMode === prevMode && nextBookingId === prevBookingId) {
      return
    }

    suggestedDepositSource = ''
    await initializeForm()
    suggestedDepositSource = suggestedDepositKey()
    syncDiscountFromSavedTotals()
  }
)

function suggestedDepositKey() {
  return state.value.items.map(item => `${item.productId}:${item.quantity}:${item.deposit}`).join('|')
}

watch(
  suggestedPricing,
  (pricing) => {
    if (!isInitialized.value) {
      return
    }

    const nextKey = suggestedDepositKey()
    const itemsChanged = suggestedDepositSource !== '' && suggestedDepositSource !== nextKey

    state.value.totalCost = pricing.totalCost

    if (!isEditMode.value || itemsChanged) {
      state.value.deposit = pricing.deposit
    }

    suggestedDepositSource = nextKey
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

      if (/auto|scroll/.test(overflowY)) {
        parent.scrollTo({ top: 0, behavior })
        return
      }

      parent = parent.parentElement
    }

    window.scrollTo({ top: 0, behavior })
  })
}

await initializeForm()
suggestedDepositSource = suggestedDepositKey()
syncDiscountFromSavedTotals()
</script>

<template>
  <UForm
    id="admin-booking-form"
    ref="formRoot"
    :state="state"
    :validate="validateForm"
    class="space-y-6 pb-24 xl:pb-0"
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
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="space-y-4"
    >
      <div class="h-32 animate-pulse rounded-2xl border border-default bg-elevated/40" />
      <div class="h-72 animate-pulse rounded-2xl border border-default bg-elevated/40" />
      <div class="h-80 animate-pulse rounded-2xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="divide-y divide-default md:divide-y-0 md:space-y-6">
          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <h3 class="text-lg font-semibold tracking-tight text-highlighted">
              Срок
            </h3>
            <div class="mt-5 grid gap-4 sm:grid-cols-2">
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
            </div>
          </section>

          <AdminBookingCustomerSection />
          <AdminBookingFulfillment />
          <AdminBookingItemsSection :limit-quantity-to-stock="props.mode === 'create'" />
        </div>

        <div class="divide-y divide-default md:divide-y-0 md:space-y-4 xl:sticky xl:top-20 xl:self-start">
          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <h3 class="text-lg font-semibold tracking-tight text-highlighted">
              Статус
            </h3>
            <UFormField
              class="mt-4"
              label="Статус"
              name="status"
            >
              <USelect
                :model-value="state.status"
                :items="bookingStatusOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full"
                @update:model-value="onStatusChange"
              />
            </UFormField>
            <p class="mt-2 text-sm text-muted">
              {{ statusHint }}
            </p>
          </section>

          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <div class="flex items-baseline justify-between gap-3">
              <h3 class="text-lg font-semibold tracking-tight text-highlighted">
                Счёт
              </h3>
              <p class="text-sm text-muted">
                {{ state.items.length }} поз. · {{ totalItemsCount }} шт.
              </p>
            </div>
            <p class="mt-1.5 text-sm leading-relaxed text-muted">
              Сумма по товарам. Скидка пересчитывает итог, залог не меняет.
            </p>

            <div class="mt-5 space-y-4">
              <UFormField
                label="Сумма"
                name="totalCost"
              >
                <UInputNumber
                  :model-value="state.totalCost"
                  :min="0"
                  size="md"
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
                    size="md"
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
                    size="md"
                    class="w-full"
                    @update:model-value="onDiscountAmountChange"
                  />
                </UFormField>
              </div>

              <div class="border-t border-default pt-4 md:rounded-2xl md:border-t-0 md:bg-elevated/60 md:px-4 md:pt-3 md:py-3">
                <p class="text-sm text-muted">
                  К оплате
                </p>
                <p class="mt-1 text-2xl font-semibold tracking-tight text-highlighted">
                  {{ formatPrice(state.saleTotalCost) }} ₽
                </p>
                <p
                  v-if="saleDiscountValue > 0"
                  class="mt-1 text-sm text-muted"
                >
                  Скидка {{ formatPrice(saleDiscountValue) }} ₽
                  <span v-if="state.saleAmount > 0">· {{ state.saleAmount }}%</span>
                </p>
              </div>
            </div>
          </section>

          <AdminBookingDeposit
            v-model:ask-in-progress="askDepositForInProgress"
            v-model:ask-return="askDepositReturn"
            :booking-id="isEditMode ? bookingId : undefined"
            @update:open="hasOpenDeposit = $event"
            @confirm-in-progress="confirmInProgress"
            @answer-deposit-return="answerDepositReturn"
          />

          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <AdminBookingDateTimeField
              v-model="state.closeDate"
              label="Дата закрытия"
              name="closeDate"
              description="Когда аренда завершена."
              clearable
            />

            <UAlert
              v-if="submitError"
              class="mt-4"
              color="error"
              variant="soft"
              icon="i-lucide-circle-alert"
              :description="submitError"
            />

            <div class="mt-5 flex flex-col gap-2">
              <UButton
                type="submit"
                color="primary"
                size="md"
                class="hidden justify-center xl:inline-flex"
                :loading="isSubmitting"
                :disabled="isLoading"
              >
                {{ submitLabel }}
              </UButton>
              <UButton
                to="/admin/bookings"
                color="neutral"
                variant="ghost"
                class="justify-center"
              >
                Отмена
              </UButton>
              <UButton
                v-if="isEditMode"
                type="button"
                color="error"
                variant="link"
                class="justify-center"
                @click="deleteConfirmModal = true"
              >
                Удалить бронь
              </UButton>
            </div>
          </section>
        </div>
      </div>

      <div class="fixed inset-x-0 bottom-0 z-20 border-t border-default bg-default px-4 py-3 xl:hidden">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs text-muted">
              К оплате
            </p>
            <p class="truncate text-lg font-semibold text-highlighted">
              {{ formatPrice(state.saleTotalCost) }} ₽
            </p>
          </div>
          <UButton
            type="submit"
            color="primary"
            :loading="isSubmitting"
            :disabled="isLoading"
          >
            {{ submitLabel }}
          </UButton>
        </div>
      </div>
    </template>

    <ConfirmOperationModal
      v-model:open="deleteConfirmModal"
      :operation="submitDeleteBookingOptions"
    />
  </UForm>
</template>
