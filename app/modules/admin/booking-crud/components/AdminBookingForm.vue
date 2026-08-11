<script lang="ts" setup>
/* eslint-disable perfectionist/sort-imports */
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'
import type { AdminUserSearchItemResponse } from '#shared/types/admin/response/user-search-response'
import type {
  AdminBookingFormState,
  AdminBookingFormSubmitEvent
} from '../types/form'

import { createError, navigateTo } from '#app'
import { BookingStatus } from '#shared/enums/bookings'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import UserSearchModal from '~/common/admin/UserSearchModal.vue'
import { ApiError } from '~/common/api/client'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminBookingForm } from '../api/booking-crud.api'
import { useCreateBooking } from '../composables/useCreateBooking'
import { useUpdateBooking } from '../composables/useUpdateBooking'
import { useAdminBookingFormStore } from '../stores/booking-form'
import { validateAdminBookingForm } from '../validation/booking-form'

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
const createBooking = useCreateBooking()
const updateBooking = useUpdateBooking()

const isLoading = ref(false)
const isInitialized = ref(false)
const submitError = ref('')
const itemSelectionError = ref('')
const isUserSearchOpen = ref(false)
const isProductSearchOpen = ref(false)

const {
  categories,
  rentalPoints,
  state,
  subCategoryOptions
} = storeToRefs(bookingFormStore)

const bookingStatusOptions = [
  { label: 'Ожидает', value: BookingStatus.Pending },
  { label: 'Активна', value: BookingStatus.Active },
  { label: 'Отменена', value: BookingStatus.Cancelled },
  { label: 'Завершена', value: BookingStatus.Completed },
  { label: 'Просрочена', value: BookingStatus.Overdue }
]

const isEditMode = computed(() => props.mode === 'edit')
const isSubmitting = computed(() => createBooking.isLoading.value || updateBooking.isLoading.value)
const hasLinkedUser = computed(() => Boolean(state.value.clientId.trim()))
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
const categoryModel = computed({
  get: () => state.value.categoryId || undefined,
  set: (value: string | number | null) => {
    bookingFormStore.setCategory(typeof value === 'string' ? value : '')
    itemSelectionError.value = ''
  }
})
const subCategoryModel = computed({
  get: () => state.value.subCategoryId || undefined,
  set: (value: string | number | null) => {
    bookingFormStore.setSubCategory(typeof value === 'string' ? value : '')
    itemSelectionError.value = ''
  }
})
const totalItemsCount = computed(() => {
  return state.value.items.reduce((total, item) => total + (Number(item.quantity) || 0), 0)
})
const suggestedPricing = computed(() => {
  return bookingFormStore.calculateSuggestedPricing()
})

function formatDatePreset(date: Date) {
  return date.toISOString().slice(0, 10)
}

function setToday(field: 'startDate' | 'endDate' | 'closeDate') {
  state.value[field] = formatDatePreset(new Date())
}

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''
  itemSelectionError.value = ''

  try {
    bookingFormStore.clear()

    const response = await fetchAdminBookingForm(
      isEditMode.value ? props.bookingId : undefined
    )

    bookingFormStore.initialize(response)
    isInitialized.value = true
  } catch (error) {
    if (error instanceof ApiError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.statusMessage
      })
    }

    throw error
  } finally {
    isLoading.value = false
  }
}

function handleUserSelect(payload: AdminUserSearchItemResponse) {
  bookingFormStore.selectUser(payload)
}

function handleProductSelect(payload: Pick<
  AdminProductSearchItemResponse,
  'name'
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

async function submit(event: AdminBookingFormSubmitEvent<AdminBookingFormState>) {
  submitError.value = ''

  try {
    if (isEditMode.value && props.bookingId) {
      const payload = bookingFormStore.buildUpdatePayload(props.bookingId)

      await updateBooking.execute(payload)
      await initializeForm()
      return
    }

    const payload = bookingFormStore.buildCreatePayload()
    const response = await createBooking.execute(payload)

    if (response?.id) {
      await navigateTo(`/admin/bookings/${response.id}`)
    }
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить бронь'
  } finally {
    event.preventDefault()
  }
}

watch(
  () => [props.mode, props.bookingId] as const,
  async ([nextMode, nextBookingId], [prevMode, prevBookingId]) => {
    if (nextMode === prevMode && nextBookingId === prevBookingId) {
      return
    }

    await initializeForm()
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
  },
  {
    deep: true
  }
)

onBeforeUnmount(() => {
  bookingFormStore.clear()
})

await initializeForm()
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
          <UFormField
            label="Дата начала"
            name="startDate"
            required
          >
            <div class="space-y-2">
              <UInput
                v-model="state.startDate"
                type="date"
                size="lg"
                class="w-full"
              />
              <UButton
                type="button"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="setToday('startDate')"
              >
                Сегодня
              </UButton>
            </div>
          </UFormField>

          <UFormField
            label="Дата окончания"
            name="endDate"
            required
          >
            <div class="space-y-2">
              <UInput
                v-model="state.endDate"
                type="date"
                size="lg"
                class="w-full"
              />
              <UButton
                type="button"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="setToday('endDate')"
              >
                Сегодня
              </UButton>
            </div>
          </UFormField>

          <UFormField
            label="Дата закрытия"
            name="closeDate"
            description="Необязательно. Обычно заполняется при завершении аренды."
          >
            <div class="space-y-2">
              <UInput
                v-model="state.closeDate"
                type="date"
                size="lg"
                class="w-full"
              />
              <div class="flex gap-2">
                <UButton
                  type="button"
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  @click="setToday('closeDate')"
                >
                  Сегодня
                </UButton>
                <UButton
                  v-if="state.closeDate"
                  type="button"
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  @click="state.closeDate = ''"
                >
                  Очистить
                </UButton>
              </div>
            </div>
          </UFormField>

          <UFormField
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

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Клиент
          </h3>
          <p class="text-sm text-muted">
            Можно привязать существующего пользователя или заполнить данные вручную. Привязка пользователя необязательна.
          </p>
        </div>

        <div class="mt-5 space-y-4">
          <div class="rounded-2xl border border-dashed border-default p-4">
            <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div class="space-y-1">
                <p class="text-sm text-muted">
                  Выбранный пользователь
                </p>
                <p
                  v-if="hasLinkedUser"
                  class="font-medium text-highlighted"
                >
                  {{ state.clientFullName }}
                </p>
                <div
                  v-if="hasLinkedUser"
                  class="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted"
                >
                  <span v-if="state.customerPhone">{{ state.customerPhone }}</span>
                  <span v-if="state.customerEmail">{{ state.customerEmail }}</span>
                </div>
                <p
                  v-else
                  class="text-sm text-muted"
                >
                  Пользователь не выбран
                </p>
              </div>

              <div class="flex flex-wrap gap-2">
                <UButton
                  type="button"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-search"
                  @click="isUserSearchOpen = true"
                >
                  Выбрать пользователя
                </UButton>

                <UButton
                  v-if="hasLinkedUser"
                  type="button"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-x"
                  @click="bookingFormStore.clearSelectedUser()"
                >
                  Отвязать
                </UButton>
              </div>
            </div>
          </div>

          <UAlert
            v-if="hasLinkedUser"
            color="primary"
            variant="soft"
            icon="i-lucide-info"
            description="При выборе пользователя имя, фамилия, отчество, телефон и почта автоматически подставляются в форму. При необходимости их можно отредактировать вручную."
          />

          <div class="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <UFormField
              label="Имя"
              name="customerFirstName"
              :required="!hasLinkedUser"
            >
              <UInput
                v-model="state.customerFirstName"
                placeholder="Иван"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Фамилия"
              name="customerSurname"
              :required="!hasLinkedUser"
            >
              <UInput
                v-model="state.customerSurname"
                placeholder="Иванов"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Отчество"
              name="customerPatronymic"
            >
              <UInput
                v-model="state.customerPatronymic"
                placeholder="Иванович"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <PhoneInput
              v-model="state.customerPhone"
              name="customerPhone"
              label="Телефон клиента"
              size="lg"
              autocomplete="tel"
              :required="!hasLinkedUser"
            />

            <UFormField
              label="Почта клиента"
              name="customerEmail"
              class="xl:col-span-2"
            >
              <UInput
                v-model="state.customerEmail"
                type="email"
                placeholder="user@example.com"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Комментарий"
              name="comment"
              class="lg:col-span-2"
            >
              <UTextarea
                v-model="state.comment"
                :rows="4"
                autoresize
                placeholder="Внутренний комментарий по броне"
                class="w-full"
              />
            </UFormField>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Товары в брони
          </h3>
          <p class="text-sm text-muted">
            Для добавления товара сначала выберите категорию и подкатегорию, затем откройте модалку поиска.
          </p>
        </div>

        <div class="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <UFormField
            label="Категория"
            name="categoryId"
          >
            <USelect
              v-model="categoryModel"
              :items="categories"
              value-key="value"
              label-key="label"
              placeholder="Выберите категорию"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Подкатегория"
            name="subCategoryId"
          >
            <USelect
              v-model="subCategoryModel"
              :items="subCategoryOptions"
              value-key="value"
              label-key="label"
              :disabled="!state.categoryId"
              placeholder="Выберите подкатегорию"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <div class="flex items-end">
            <UButton
              type="button"
              color="primary"
              variant="solid"
              icon="i-lucide-plus"
              :disabled="!state.categoryId || !state.subCategoryId"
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
                    ID: {{ item.productId }}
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
      </div>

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
              Итоговая стоимость
            </p>
            <p class="mt-2 text-xl font-semibold text-highlighted">
              {{ formatPrice(state.totalCost) }} ₽
            </p>
            <p class="mt-1 text-sm text-muted">
              Залог: {{ formatPrice(state.deposit) }} ₽
            </p>
          </div>
        </div>

        <p class="mt-4 text-sm text-muted">
          После изменения дат, количества или состава товаров суммы подставляются автоматически, но при необходимости их можно скорректировать вручную перед сохранением.
        </p>
        <div class="flex gap-4 flex-wrap mt-6">
          <UFormField
            label="Итоговая стоимость"
            class="flex-1"
            name="totalCost"
            description="Подставляется автоматически по датам, количеству и цене выбранных товаров. При необходимости сумму можно скорректировать вручную."
          >
            <UInputNumber
              v-model="state.totalCost"
              :min="0"
              :step="100"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Залог"
            name="deposit"
            class="flex-1"
            description="Подставляется автоматически по выбранным товарам и их количеству. При необходимости сумму можно скорректировать вручную."
          >
            <UInputNumber
              v-model="state.deposit"
              :min="0"
              :step="100"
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

    <UserSearchModal
      v-model:open="isUserSearchOpen"
      @select="handleUserSelect"
    />

    <ProductSearchModal
      v-model:open="isProductSearchOpen"
      v-bind="{
        categoryUUID: state.categoryId,
        subcategoryUUID: state.subCategoryId
      }"
      @select="handleProductSelect"
    />
  </UForm>
</template>
