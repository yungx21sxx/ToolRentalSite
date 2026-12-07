<script lang="ts" setup>
import type { AdminProductSearchItemResponse } from '#shared/types/admin/response/product-search.response'
import type { AdminUserSearchItemResponse } from '#shared/types/admin/response/user-search-response'
import type { AdminCreatedUser } from '#shared/types/admin/user-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import type { AdminSaleOrderFormState } from '../types/form'
import { storeToRefs } from 'pinia'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { createError, navigateTo } from '#app'
import {
  calculateBookingSaleDiscountValue,
  calculateBookingSaleTotalCost,
  normalizeBookingMoney,
  payableFromDiscountAmount,
  salePercentFromDiscountAmount
} from '#shared/utils/booking-pricing'
import AdminUserCreateModal from '~/common/admin/AdminUserCreateModal.vue'
import ProductSearchModal from '~/common/admin/ProductSearchModal.vue'
import UserSearchModal from '~/common/admin/UserSearchModal.vue'
import { ApiError } from '~/common/api/client'
import DeliveryQuoteField from '~/common/ui/delivery/DeliveryQuoteField.vue'
import { formatPrice } from '~/common/utils/prices'
import { createAdminSaleOrderRequest, fetchAdminSaleOrderForm, fetchSalePointStock, updateAdminSaleOrderRequest } from '../api/sale-order-crud.api'
import { useAdminSaleOrderFormStore } from '../stores/sale-order-form'
import { validateAdminSaleOrderForm } from '../validation/sale-order-form'

const props = defineProps<{
  saleOrderId?: string
}>()

const saleOrderFormStore = useAdminSaleOrderFormStore()
const { state, rentalPoints, extraServices, isSelfPickup, itemsTotal, extraServicesTotal } = storeToRefs(saleOrderFormStore)

const isLoading = ref(false)
const isInitialized = ref(false)
const isSubmitting = ref(false)
const submitError = ref('')
const formErrors = ref<string[]>([])
const isUserSearchOpen = ref(false)
const isCreateUserOpen = ref(false)
const isProductSearchOpen = ref(false)
const itemSelectionError = ref('')
const errorSummaryRef = ref<HTMLElement | null>(null)
const discountMode = ref<'percent' | 'amount'>('percent')
const discountAmount = ref(0)

const orderTypeOptions: Array<{ label: string, value: OrderType }> = [
  { label: 'Самовывоз', value: 'self-pickup' },
  { label: 'Доставка', value: 'delivery' }
]

const hasLinkedUser = computed(() => Boolean(state.value.clientId.trim()))
const totalItemsCount = computed(() => {
  return state.value.items.reduce((total, item) => total + (Number(item.quantity) || 0), 0)
})
const clientInitials = computed(() => {
  return state.value.clientFullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
})
const selectedPointLabel = computed(() => {
  return rentalPoints.value.find(point => point.value === state.value.pickupPointId)?.label ?? ''
})
const orderTypeLabel = computed(() => {
  return orderTypeOptions.find(option => option.value === state.value.orderType)?.label ?? ''
})
const unitsLabel = computed(() => {
  return `${totalItemsCount.value} ${ruPlural(totalItemsCount.value, 'единица', 'единицы', 'единиц')}`
})
const isEditMode = computed(() => Boolean(props.saleOrderId))
const pageTitle = computed(() => isEditMode.value ? 'Редактирование продажи' : 'Новая продажа')
const submitLabel = computed(() => isEditMode.value ? 'Сохранить изменения' : 'Сохранить')
const positionsLabel = computed(() => {
  return `${state.value.items.length} ${ruPlural(state.value.items.length, 'позиция', 'позиции', 'позиций')}`
})
const suggestedPricing = computed(() => saleOrderFormStore.calculateSuggestedPricing())
const saleDiscountValue = computed(() => {
  return Math.max(0, normalizeBookingMoney(state.value.totalCost) - normalizeBookingMoney(state.value.saleTotalCost))
})
const extraServiceItems = computed(() => {
  return extraServices.value.map(service => ({
    id: service.id,
    label: `${service.name} — ${formatPrice(service.price)} ₽`
  }))
})

watch(() => state.value.deliveryQuote, (quote) => {
  if (quote?.address) {
    state.value.deliveryAddress = quote.address
  }
})

function ruPlural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return one
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few
  }

  return many
}

async function initializeForm() {
  isLoading.value = true
  isInitialized.value = false
  submitError.value = ''

  try {
    saleOrderFormStore.clear()
    const response = await fetchAdminSaleOrderForm(props.saleOrderId)
    saleOrderFormStore.setRentalPoints(response.rentalPoints)
    saleOrderFormStore.setExtraServices(response.extraServices)

    if (response.saleOrder) {
      saleOrderFormStore.hydrate(response.saleOrder)
      syncDiscountFromSavedTotals()
    }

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
  saleOrderFormStore.selectUser(payload)
}

function handleUserCreated(user: AdminCreatedUser) {
  saleOrderFormStore.selectUser({
    uuid: user.id,
    name: user.name,
    surname: user.surname,
    patronymic: user.patronymic,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email
  })
}

function otherSalePoints(item: AdminSaleOrderFormState['items'][number]) {
  return (item.salePoints ?? []).filter(point => point.rentalPointId !== state.value.pickupPointId && point.saleStock > 0)
}

function formatOtherSalePoints(item: AdminSaleOrderFormState['items'][number]) {
  return otherSalePoints(item)
    .map(point => `${point.label} — ${point.saleStock} шт.`)
    .join(', ')
}

function openProductSearch() {
  if (!state.value.pickupPointId) {
    itemSelectionError.value = 'Сначала выберите пункт выдачи: остаток списывается с него.'
    return
  }

  itemSelectionError.value = ''
  isProductSearchOpen.value = true
}

function handleProductSelect(payload: Pick<
  AdminProductSearchItemResponse,
  'name' | 'SKU' | 'uuid' | 'salePrice' | 'saleStock' | 'salePoints'
>) {
  itemSelectionError.value = ''

  const result = saleOrderFormStore.addProduct(payload)
  const elsewhere = payload.salePoints
    .filter(point => point.rentalPointId !== state.value.pickupPointId && point.saleStock > 0)
    .map(point => `${point.label} — ${point.saleStock} шт.`)
    .join(', ')

  if (result === 'empty') {
    itemSelectionError.value = elsewhere
      ? `«${payload.name}» нет на выбранном пункте. Есть: ${elsewhere}`
      : `«${payload.name}» нет в наличии.`
  }

  if (result === 'limit') {
    const item = state.value.items.find(current => current.productId === payload.uuid)
    itemSelectionError.value = `На выбранном пункте для «${payload.name}» доступно ${item?.saleStock ?? payload.saleStock} шт.`
  }
}

function onQuantityChange(item: AdminSaleOrderFormState['items'][number], value: number | null | undefined) {
  const stock = Number.isFinite(item.saleStock) ? item.saleStock : 1
  const quantity = Math.round(Number(value))

  if (!Number.isFinite(quantity)) {
    return
  }

  item.quantity = Math.min(stock, Math.max(1, quantity))
}

function lineTotal(price: number, quantity: number) {
  return price * (Number(quantity) || 0)
}

function onFormError(event: { errors?: Array<{ message: string }> }) {
  formErrors.value = (event.errors ?? []).map(error => error.message)
  nextTick(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    errorSummaryRef.value?.focus({ preventScroll: true })
    errorSummaryRef.value?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start'
    })
  })
}

async function submit(event: SubmitEvent) {
  submitError.value = ''
  formErrors.value = []
  isSubmitting.value = true

  try {
    if (props.saleOrderId) {
      await updateAdminSaleOrderRequest(saleOrderFormStore.buildUpdatePayload(props.saleOrderId))
    } else {
      await createAdminSaleOrderRequest(saleOrderFormStore.buildCreatePayload())
    }

    await navigateTo('/admin/sales/orders')
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось сохранить продажу'
  } finally {
    isSubmitting.value = false
    event.preventDefault()
  }
}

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

watch(() => state.value.pickupPointId, async (pickupPointId, previousPointId) => {
  if (!isInitialized.value || !pickupPointId || pickupPointId === previousPointId) {
    return
  }

  const productIds = state.value.items.map(item => item.productId)

  if (!productIds.length) {
    return
  }

  try {
    const response = await fetchSalePointStock({
      pickupPointId,
      productIds
    })
    saleOrderFormStore.applyPointStocks(response.items)
  } catch (error) {
    submitError.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось обновить остатки выбранного пункта'
  }
})

watch(suggestedPricing, (pricing) => {
  if (!isInitialized.value) {
    return
  }

  state.value.totalCost = pricing.totalCost
  applyDiscount(pricing.totalCost)
})

onBeforeUnmount(() => {
  saleOrderFormStore.clear()
})

await initializeForm()
</script>

<template>
  <UForm
    :state="state" :validate="validateAdminSaleOrderForm" class="mx-auto w-full min-w-0 space-y-6"
    @error="onFormError" @submit="submit"
  >
    <div class="space-y-3">
      <UButton
        to="/admin/sales/orders" color="neutral" variant="ghost" icon="i-lucide-arrow-left" size="sm"
        class="-ml-2"
      >
        К списку продаж
      </UButton>
      <div class="space-y-1">
        <h2 class="text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
          {{ pageTitle }}
        </h2>
        <p class="max-w-2xl text-sm text-muted">
          Клиент, способ получения и состав чека. Итог считается по цене и количеству выбранных товаров.
        </p>
      </div>
    </div>

    <div v-if="isLoading && !isInitialized" class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="space-y-4">
        <div class="h-44 animate-pulse rounded-2xl border border-default bg-elevated/40" />
        <div class="h-56 animate-pulse rounded-2xl border border-default bg-elevated/40" />
        <div class="h-64 animate-pulse rounded-2xl border border-default bg-elevated/40" />
      </div>
      <div class="h-72 animate-pulse rounded-2xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="isInitialized">
      <div
        v-if="submitError || formErrors.length" ref="errorSummaryRef" role="alert" tabindex="-1"
        class="rounded-2xl border border-error/30 bg-error/5 px-5 py-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-error/40"
      >
        <p class="font-medium text-highlighted">
          Проверьте форму
        </p>
        <p v-if="submitError" class="mt-1 text-muted">
          {{ submitError }}
        </p>
        <ul v-else class="mt-2 space-y-1 text-muted">
          <li v-for="message in formErrors" :key="message">
            {{ message }}
          </li>
        </ul>
      </div>

      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div class="min-w-0 divide-y divide-default md:divide-y-0 md:space-y-4">
          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <div class="flex items-start gap-3">
              <div
                class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-elevated text-muted"
                aria-hidden="true"
              >
                <UIcon name="i-lucide-user-round" class="size-5" />
              </div>
              <div class="min-w-0">
                <h3 class="text-lg font-semibold tracking-tight text-highlighted">
                  Клиент
                </h3>
                <p class="mt-1.5 text-sm leading-relaxed text-muted">
                  Если телефон или почта уже есть, к продаже привяжется этот пользователь.
                </p>
              </div>
            </div>

            <UFormField name="clientId" class="mt-5">
              <div
                v-if="hasLinkedUser"
                class="flex flex-col gap-4 border-t border-dashed border-default pt-4 sm:flex-row sm:items-center md:rounded-2xl md:border-t-0 md:bg-elevated/50 md:px-4 md:pt-4 md:py-4"
              >
                <div
                  class="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
                  aria-hidden="true"
                >
                  {{ clientInitials }}
                </div>
                <div class="min-w-0 flex-1 space-y-1">
                  <p class="truncate font-medium text-highlighted">
                    {{ state.clientFullName }}
                  </p>
                  <div class="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
                    <span v-if="state.customerPhone">{{ state.customerPhone }}</span>
                    <span v-if="state.customerEmail" class="truncate">{{ state.customerEmail }}</span>
                  </div>
                </div>
                <div class="flex shrink-0 flex-wrap gap-2">
                  <UButton
                    type="button" color="neutral" variant="outline" size="sm" icon="i-lucide-search"
                    @click="isUserSearchOpen = true"
                  >
                    Сменить
                  </UButton>
                  <UButton
                    type="button" color="primary" variant="soft" size="sm" icon="i-lucide-user-plus"
                    @click="isCreateUserOpen = true"
                  >
                    Создать
                  </UButton>
                  <UButton
                    type="button" color="neutral" variant="ghost" size="sm" icon="i-lucide-x"
                    @click="saleOrderFormStore.clearSelectedUser()"
                  >
                    Отвязать
                  </UButton>
                </div>
              </div>

              <div
                v-else
                class="flex flex-col items-center gap-4 border-t border-dashed border-default pt-5 text-center md:rounded-2xl md:border md:border-dashed md:border-default md:px-4 md:py-8 md:pt-8"
              >
                <p class="max-w-sm text-sm leading-relaxed text-muted">
                  Клиент не выбран. Найдите его в базе или создайте карточку прямо отсюда.
                </p>
                <div class="flex flex-wrap justify-center gap-2">
                  <UButton
                    type="button" color="neutral" variant="outline" icon="i-lucide-search"
                    @click="isUserSearchOpen = true"
                  >
                    Выбрать пользователя
                  </UButton>
                  <UButton
                    type="button" color="primary" variant="soft" icon="i-lucide-user-plus"
                    @click="isCreateUserOpen = true"
                  >
                    Создать клиента
                  </UButton>
                </div>
              </div>
            </UFormField>
          </section>

          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <div class="flex items-start gap-3">
              <div
                class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-elevated text-muted"
                aria-hidden="true"
              >
                <UIcon name="i-lucide-map-pin" class="size-5" />
              </div>
              <div class="min-w-0">
                <h3 class="text-lg font-semibold tracking-tight text-highlighted">
                  Получение
                </h3>
                <p class="mt-1.5 text-sm leading-relaxed text-muted">
                  Самовывоз или доставка. Пункт выдачи нужен в обоих случаях.
                </p>
              </div>
            </div>

            <div class="mt-5 space-y-4">
              <UFormField label="Тип заказа" name="orderType">
                <div class="grid grid-cols-2 gap-1 rounded-2xl bg-elevated p-1" role="group" aria-label="Тип заказа">
                  <UButton
                    v-for="option in orderTypeOptions" :key="option.value" type="button" color="neutral"
                    :variant="state.orderType === option.value ? 'solid' : 'ghost'"
                    :icon="option.value === 'self-pickup' ? 'i-lucide-store' : 'i-lucide-truck'" class="justify-center"
                    :aria-pressed="state.orderType === option.value"
                    @click="saleOrderFormStore.setOrderType(option.value)"
                  >
                    {{ option.label }}
                  </UButton>
                </div>
              </UFormField>

              <UFormField
                label="Пункт выдачи" name="pickupPointId"
                description="Остаток продажи списывается с этого пункта." required
              >
                <USelect
                  v-model="state.pickupPointId" :items="rentalPoints" value-key="value" label-key="label"
                  placeholder="Выберите пункт выдачи" class="w-full"
                />
              </UFormField>

              <DeliveryQuoteField
                v-if="!isSelfPickup"
                v-model="state.deliveryQuote"
                v-model:address-draft="state.deliveryAddressDraft"
                v-model:cost="state.deliveryCost"
                variant="admin"
                name="deliveryAddress"
                required
                :saved-address="state.deliveryAddress"
                :saved-cost="state.deliveryCost"
              />

              <UFormField label="Комментарий" name="comment">
                <UTextarea
                  v-model="state.comment" :rows="3" autoresize placeholder="Заметка для сотрудников"
                  class="w-full"
                />
              </UFormField>
            </div>
          </section>

          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="flex items-start gap-3">
                <div
                  class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-elevated text-muted"
                  aria-hidden="true"
                >
                  <UIcon name="i-lucide-package" class="size-5" />
                </div>
                <div class="min-w-0">
                  <h3 class="text-lg font-semibold tracking-tight text-highlighted">
                    Товары
                  </h3>
                  <p class="mt-1.5 text-sm leading-relaxed text-muted">
                    Количество ограничено остатком выбранного пункта выдачи.
                  </p>
                </div>
              </div>
              <UButton
                v-if="state.items.length" type="button" color="neutral" variant="outline" icon="i-lucide-plus"
                class="shrink-0 justify-center" @click="openProductSearch"
              >
                Добавить товар
              </UButton>
            </div>

            <UAlert
              v-if="itemSelectionError" class="mt-4" color="warning" variant="soft" icon="i-lucide-circle-alert"
              :description="itemSelectionError"
            />

            <UFormField name="items" class="mt-5">
              <button
                v-if="!state.items.length" type="button"
                class="flex w-full cursor-pointer flex-col items-center gap-3 border-t border-dashed border-default pt-5 text-center transition duration-200 motion-reduce:transition-none md:rounded-2xl md:border md:border-dashed md:border-default md:px-4 md:py-10 md:pt-10 md:hover:border-primary/40 md:hover:bg-primary/5"
                @click="openProductSearch"
              >
                <span
                  class="flex size-11 items-center justify-center rounded-2xl bg-elevated text-muted"
                  aria-hidden="true"
                >
                  <UIcon name="i-lucide-plus" class="size-5" />
                </span>
                <span class="text-sm font-medium text-highlighted">
                  Выбрать товары
                </span>
                <span class="text-sm text-muted">
                  Пока в продаже нет ни одной позиции
                </span>
              </button>

              <div v-else class="overflow-hidden md:rounded-2xl md:border md:border-default">
                <div
                  class="hidden grid-cols-[minmax(0,1fr)_8.5rem_7rem_6.5rem_2.5rem] gap-3 border-b border-default bg-elevated/50 px-4 py-2 text-xs font-medium text-muted md:grid"
                >
                  <span>Товар</span>
                  <span>Цена, ₽</span>
                  <span>Кол-во</span>
                  <span class="text-right">Сумма</span>
                  <span class="sr-only">Действие</span>
                </div>

                <div
                  v-for="(item, index) in state.items" :key="item.productId"
                  class="grid items-center gap-3 border-b border-default py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_8.5rem_7rem_6.5rem_2.5rem] md:px-4"
                >
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-highlighted">
                      {{ item.productName }}
                    </p>
                    <p class="mt-0.5 truncate text-xs text-muted">
                      {{ item.productSKU || 'Без артикула' }}
                    </p>
                    <p class="mt-1 text-xs text-muted">
                      <template v-if="selectedPointLabel">
                        Списывается с «{{ selectedPointLabel }}»: {{ item.saleStock }} шт.
                      </template>
                      <template v-else>
                        Выберите пункт выдачи, чтобы списать остаток.
                      </template>
                    </p>
                    <p v-if="otherSalePoints(item).length" class="mt-1 text-xs text-muted">
                      Ещё есть: {{ formatOtherSalePoints(item) }}
                    </p>
                  </div>
                  <UFormField :name="`items.${index}.salePrice`" label="Цена, ₽" class="[&_label]:sm:sr-only">
                    <UInputNumber v-model="item.salePrice" :min="0" size="sm" class="w-full" />
                  </UFormField>
                  <UFormField :name="`items.${index}.quantity`" label="Количество" class="[&_label]:sm:sr-only">
                    <UInputNumber
                      :model-value="item.quantity" :min="1" :max="item.saleStock" :step="1" size="sm"
                      class="w-full" @update:model-value="onQuantityChange(item, $event)"
                    />
                  </UFormField>
                  <p class="text-sm font-medium tabular-nums text-highlighted sm:text-right">
                    {{ formatPrice(lineTotal(item.salePrice, item.quantity)) }} ₽
                  </p>
                  <UButton
                    type="button" color="neutral" variant="ghost" size="sm" icon="i-lucide-trash-2"
                    class="justify-self-end" :aria-label="`Удалить ${item.productName}`"
                    @click="saleOrderFormStore.removeProduct(item.productId)"
                  />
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
                    Выберите уже созданные или добавьте новую. Одинаковое название не создаёт копию.
                  </p>
                </div>

                <UButton
                  type="button" color="neutral" variant="soft" icon="i-lucide-plus"
                  @click="saleOrderFormStore.addNewExtraService()"
                >
                  Добавить услугу
                </UButton>
              </div>

              <UFormField name="extraServiceIds" label="Уже созданные">
                <USelectMenu
                  v-model="state.extraServiceIds" :items="extraServiceItems" value-key="id" label-key="label"
                  multiple placeholder="Выберите услуги" class="w-full"
                />
              </UFormField>

              <div
                v-if="!state.newExtraServices.length"
                class="border-t border-dashed border-default pt-4 text-sm leading-relaxed text-muted md:rounded-2xl md:border md:border-dashed md:border-default md:p-5 md:pt-5"
              >
                Новые доп. услуги пока не добавлены.
              </div>

              <div v-else class="divide-y divide-default md:space-y-3 md:divide-y-0">
                <div
                  v-for="(service, index) in state.newExtraServices" :key="`extra-service-${index}`"
                  class="py-4 first:pt-0 last:pb-0 md:rounded-2xl md:border md:border-default md:p-4 md:py-4"
                >
                  <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_auto] lg:items-end">
                    <UFormField :name="`newExtraServices.${index}.name`" label="Название услуги">
                      <UInput
                        v-model="service.name" size="md" class="w-full"
                        placeholder="Например, монтаж, расходники, выезд"
                      />
                    </UFormField>

                    <UFormField :name="`newExtraServices.${index}.price`" label="Стоимость">
                      <UInputNumber v-model="service.price" :min="0" size="md" class="w-full" />
                    </UFormField>

                    <UButton
                      type="button" color="error" variant="ghost" icon="i-lucide-trash-2"
                      @click="saleOrderFormStore.removeNewExtraService(index)"
                    >
                      Удалить
                    </UButton>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="max-md:py-6 max-md:first:pt-0 max-md:last:pb-0 md:rounded-2xl md:border md:border-default md:bg-default md:p-5 md:shadow-sm lg:p-6">
            <h3 class="mb-5 text-lg font-semibold tracking-tight text-highlighted">
              Оплата
            </h3>
            <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <UFormField
                label="Сумма" name="totalCost"
                description="Стоимость продажи до скидки. Подставляется по товарам и доп. услугам."
              >
                <UInputNumber
                  :model-value="state.totalCost" :min="0" size="md" class="w-full"
                  @update:model-value="onTotalCostChange"
                />
              </UFormField>

              <div class="space-y-3">
                <p class="text-sm font-medium text-highlighted">
                  Скидка
                </p>
                <div
                  class="grid grid-cols-2 gap-1 rounded-2xl bg-elevated p-1" role="group"
                  aria-label="Как указать скидку"
                >
                  <UButton
                    type="button" color="neutral" :variant="discountMode === 'percent' ? 'solid' : 'ghost'"
                    class="justify-center" @click="setDiscountMode('percent')"
                  >
                    Процент
                  </UButton>
                  <UButton
                    type="button" color="neutral" :variant="discountMode === 'amount' ? 'solid' : 'ghost'"
                    class="justify-center" @click="setDiscountMode('amount')"
                  >
                    Сумма
                  </UButton>
                </div>
                <UFormField v-if="discountMode === 'percent'" label="Процент скидки" name="saleAmount">
                  <UInputNumber
                    :model-value="state.saleAmount" :min="0" :max="100" size="md" class="w-full"
                    @update:model-value="onDiscountPercentChange"
                  />
                </UFormField>
                <UFormField v-else label="Сумма скидки, ₽" name="saleTotalCost">
                  <UInputNumber
                    :model-value="discountAmount" :min="0" :max="state.totalCost" size="md" class="w-full"
                    @update:model-value="onDiscountAmountChange"
                  />
                </UFormField>
                <p class="text-sm text-muted">
                  Итого: {{ formatPrice(state.saleTotalCost) }} ₽
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside class="min-w-0 xl:sticky xl:top-4">
          <section class="overflow-hidden border-t border-default pt-6 md:rounded-2xl md:border md:border-default md:bg-default md:pt-0 md:shadow-sm">
            <div class="border-b border-default py-5 md:px-5">
              <p class="text-xs font-medium tracking-wide text-muted uppercase">
                Чек
              </p>
              <p class="mt-2 text-3xl font-semibold tracking-tight text-highlighted tabular-nums">
                {{ formatPrice(state.saleTotalCost) }} ₽
              </p>
              <p class="mt-1 text-sm text-muted">
                {{ positionsLabel }} · {{ unitsLabel }}
              </p>
            </div>

            <dl class="space-y-3 py-4 text-sm md:px-5">
              <div class="flex items-start justify-between gap-3">
                <dt class="text-muted">
                  Клиент
                </dt>
                <dd class="max-w-[12rem] truncate text-right text-highlighted">
                  {{ hasLinkedUser ? state.clientFullName : 'Не выбран' }}
                </dd>
              </div>
              <div class="flex items-start justify-between gap-3">
                <dt class="text-muted">
                  Товары
                </dt>
                <dd class="text-right text-highlighted tabular-nums">
                  {{ formatPrice(itemsTotal) }} ₽
                </dd>
              </div>
              <div
                v-if="state.extraServiceIds.length || state.newExtraServices.length"
                class="flex items-start justify-between gap-3"
              >
                <dt class="text-muted">
                  Доп. услуги
                </dt>
                <dd class="text-right text-highlighted tabular-nums">
                  {{ formatPrice(extraServicesTotal) }} ₽
                </dd>
              </div>
              <div v-if="saleDiscountValue > 0" class="flex items-start justify-between gap-3">
                <dt class="text-muted">
                  Скидка
                </dt>
                <dd class="text-right text-highlighted tabular-nums">
                  −{{ formatPrice(saleDiscountValue) }} ₽
                </dd>
              </div>
              <div class="flex items-start justify-between gap-3">
                <dt class="text-muted">
                  Получение
                </dt>
                <dd class="text-right text-highlighted">
                  {{ orderTypeLabel }}
                </dd>
              </div>
              <div v-if="selectedPointLabel" class="flex items-start justify-between gap-3">
                <dt class="shrink-0 text-muted">
                  Пункт
                </dt>
                <dd class="max-w-[12rem] text-right text-highlighted">
                  {{ selectedPointLabel }}
                </dd>
              </div>
              <div v-if="!isSelfPickup && state.deliveryAddress.trim()" class="flex items-start justify-between gap-3">
                <dt class="shrink-0 text-muted">
                  Адрес
                </dt>
                <dd class="line-clamp-2 max-w-[12rem] text-right text-highlighted">
                  {{ state.deliveryAddress }}
                </dd>
              </div>
              <div v-if="!isSelfPickup" class="flex items-start justify-between gap-3">
                <dt class="text-muted">
                  Доставка
                </dt>
                <dd class="text-right text-highlighted tabular-nums">
                  {{ formatPrice(state.deliveryCost) }} ₽
                </dd>
              </div>
            </dl>

            <div class="flex flex-col gap-2 border-t border-default py-4 md:px-5">
              <UButton type="submit" color="primary" size="md" block :loading="isSubmitting" :disabled="isLoading">
                {{ submitLabel }}
              </UButton>
              <UButton to="/admin/sales/orders" color="neutral" variant="ghost" block>
                Отмена
              </UButton>
            </div>
          </section>
        </aside>
      </div>
    </template>

    <UserSearchModal v-model:open="isUserSearchOpen" @select="handleUserSelect" />
    <AdminUserCreateModal
      v-model:open="isCreateUserOpen" link-existing-label="Привязать к продаже"
      @success="handleUserCreated"
    />
    <ProductSearchModal
      v-model:open="isProductSearchOpen" for-sale :rental-point-id="state.pickupPointId || null"
      @select="handleProductSelect"
    />
  </UForm>
</template>
