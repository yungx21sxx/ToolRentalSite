<script lang="ts" setup>
/* eslint-disable perfectionist/sort-imports */
import { createError, navigateTo } from '#app'
import { BookingStatus } from '#shared/enums/bookings'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatPrice } from '~/common/utils/prices'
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

const bookingStatusOptions = [
  { label: 'Заявка с сайта', value: BookingStatus.SiteRequest },
  { label: 'В процессе', value: BookingStatus.InProgress },
  { label: 'Забронирована', value: BookingStatus.Booked },
  { label: 'Отменена', value: BookingStatus.Cancelled },
  { label: 'Закрыта', value: BookingStatus.Closed },
  { label: 'Просрочена', value: BookingStatus.Overdue }
]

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
const isDiscountEnabled = ref(false)

function syncDiscountToggle() {
  isDiscountEnabled.value = state.value.saleAmount > 0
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
    : 'Заполните данные брони, при необходимости привяжите пользователя и добавьте товары через модалки поиска.'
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
const itemsSubtotal = computed(() => {
  return suggestedPricing.value.itemsSubtotal
})
const saleDiscountValue = computed(() => {
  return suggestedPricing.value.saleDiscountValue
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
    syncDiscountToggle()
  }
)

watch(isDiscountEnabled, (enabled) => {
  if (enabled) {
    return
  }

  state.value.saleAmount = 0
})

watch(
  suggestedPricing,
  (pricing) => {
    if (!isInitialized.value) {
      return
    }

    state.value.totalCost = pricing.totalCost
    state.value.saleTotalCost = pricing.saleTotalCost
    state.value.deposit = pricing.deposit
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

await initializeForm()
syncDiscountToggle()
</script>

<template>
  <UForm
    :state="state"
    :validate="validateAdminBookingForm"
    class="space-y-6"
    @submit="submit"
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
              Стоимость со скидкой
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ formatPrice(state.saleTotalCost) }} ₽
            </p>
            <p class="mt-1 text-sm text-muted">
              Стоимость без скидки: {{ formatPrice(itemsSubtotal) }} ₽
            </p>
            <p
              v-if="isDiscountEnabled"
              class="mt-1 text-sm text-muted"
            >
              Скидка: {{ state.saleAmount }}% ({{ formatPrice(saleDiscountValue) }} ₽)
            </p>
            <p
              v-else
              class="mt-1 text-sm text-muted"
            >
              Скидка не применяется
            </p>
            <p class="mt-1 text-sm text-muted">
              Залог: {{ formatPrice(state.deposit) }} ₽
            </p>
          </div>
        </div>

        <p class="mt-4 text-sm text-muted">
          После изменения дат, количества, состава товаров или процента скидки суммы пересчитываются автоматически. Если изменить значения вручную, форма проверит их соответствие расчету.
        </p>
        <div class="mt-6 rounded-2xl border border-default bg-elevated/30 p-4">
          <div class="flex items-center justify-between gap-4">
            <div class="space-y-1">
              <p class="text-sm font-medium text-highlighted">
                Применить скидку
              </p>
              <p class="text-sm text-muted">
                Включите, если для этой брони нужна процентная скидка.
              </p>
            </div>

            <USwitch v-model="isDiscountEnabled" />
          </div>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
          <UFormField
            v-if="isDiscountEnabled"
            label="Скидка, %"
            class="flex-1"
            name="saleAmount"
            description="Процентная скидка на всю бронь. Применяется к стоимости до скидки и не влияет на залог."
          >
            <UInputNumber
              v-model="state.saleAmount"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Стоимость до скидки"
            class="flex-1"
            name="totalCost"
            description="Подставляется автоматически по датам, количеству и цене выбранных товаров. От этой суммы рассчитывается процентная скидка."
          >
            <UInputNumber
              v-model="state.totalCost"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            v-if="isDiscountEnabled"
            label="Стоимость со скидкой"
            class="flex-1"
            name="saleTotalCost"
            description="Рассчитывается автоматически по стоимости до скидки и проценту скидки."
          >
            <UInputNumber
              v-model="state.saleTotalCost"
              :min="0"
              size="lg"
              class="w-full"
            />
          </UFormField>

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
