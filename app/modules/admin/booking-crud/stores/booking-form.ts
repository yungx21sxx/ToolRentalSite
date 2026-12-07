import type {
  AdminBookingExtraServiceOption,
  AdminBookingFormResponse,
  AdminBookingRentalPointOption,
  AdminCreateBookingDto,
  AdminEditBookingDto
} from '#shared/types/admin/booking-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type {
  AdminBookingCategoryOption,
  AdminBookingFormState,
  AdminBookingSubCategoryOption
} from '../types/form'

import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { BookingStatus } from '#shared/enums/bookings'
import {
  calculateBookingSaleDiscountValue,
  calculateBookingSaleTotalCost,
  normalizeBookingMoney,
  normalizeBookingSalePercent
} from '#shared/utils/booking-pricing'

const ONE_DAY_IN_MS = 1000 * 60 * 60 * 24

function splitCustomerName(value: string | null | undefined) {
  const [name = '', surname = '', patronymic = ''] = (value ?? '')
    .split(/\s+/)
    .map(part => part.trim())
    .filter(Boolean)
    .slice(0, 3)

  return {
    customerFirstName: name,
    customerSurname: surname,
    customerPatronymic: patronymic
  }
}

function buildCustomerName(state: AdminBookingFormState) {
  return [
    state.customerFirstName.trim(),
    state.customerSurname.trim(),
    state.customerPatronymic.trim()
  ].filter(Boolean).join(' ')
}

function createEmptyState(): AdminBookingFormState {
  return {
    startDate: '',
    endDate: '',
    closeDate: '',
    orderType: 'self-pickup',
    pickupPointId: '',
    deliveryAddress: '',
    deliveryCost: 0,
    deliveryQuote: null,
    deliveryAddressDraft: '',
    status: BookingStatus.Booked,
    saleAmount: 0,
    totalCost: 0,
    saleTotalCost: 0,
    deposit: 0,
    clientId: '',
    clientFullName: '',
    customerFirstName: '',
    customerSurname: '',
    customerPatronymic: '',
    customerPhone: '',
    customerEmail: '',
    comment: '',
    categoryId: '',
    subCategoryId: '',
    items: [],
    extraServiceIds: [],
    newExtraServices: []
  }
}

function createCategoryOptions(response: AdminBookingFormResponse): AdminBookingCategoryOption[] {
  const categoriesMap = new Map<string, AdminBookingCategoryOption>()

  for (const subCategory of response.subCategories) {
    if (categoriesMap.has(subCategory.categoryId)) {
      continue
    }

    categoriesMap.set(subCategory.categoryId, {
      value: subCategory.categoryId,
      label: subCategory.categoryName
    })
  }

  return Array.from(categoriesMap.values())
}

function createSubCategoryOptions(response: AdminBookingFormResponse): AdminBookingSubCategoryOption[] {
  return response.subCategories.map(subCategory => ({
    value: subCategory.value,
    label: subCategory.name,
    categoryId: subCategory.categoryId
  }))
}

function getRentalDays(startDate: string, endDate: string) {
  const parsedStartDate = new Date(startDate)
  const parsedEndDate = new Date(endDate)

  if (Number.isNaN(parsedStartDate.getTime()) || Number.isNaN(parsedEndDate.getTime())) {
    return 1
  }

  return Math.max(
    1,
    Math.ceil((parsedEndDate.getTime() - parsedStartDate.getTime()) / ONE_DAY_IN_MS)
  )
}

export const useAdminBookingFormStore = defineStore('admin-booking-form', () => {
  const state = reactive<AdminBookingFormState>(createEmptyState())
  const categories = ref<AdminBookingCategoryOption[]>([])
  const subCategories = ref<AdminBookingSubCategoryOption[]>([])
  const rentalPoints = ref<AdminBookingRentalPointOption[]>([])
  const extraServices = ref<AdminBookingExtraServiceOption[]>([])

  const subCategoryOptions = computed(() => {
    return subCategories.value.filter(subCategory => subCategory.categoryId === state.categoryId)
  })

  const isSelfPickup = computed(() => {
    return state.orderType === 'self-pickup'
  })

  function buildExtraServicesPayload() {
    const selectedIds = new Set(state.extraServiceIds)
    const servicesByName = new Map<string, number>()

    for (const service of extraServices.value) {
      if (!selectedIds.has(service.id)) {
        continue
      }

      servicesByName.set(service.name, service.price)
    }

    for (const service of state.newExtraServices) {
      const name = service.name.trim()

      if (!name) {
        continue
      }

      servicesByName.set(name, normalizeBookingMoney(service.price))
    }

    return [...servicesByName.entries()].map(([name, price]) => ({
      name,
      price
    }))
  }

  function resetState() {
    Object.assign(state, createEmptyState())
  }

  function setCategory(categoryId: string) {
    state.categoryId = categoryId

    if (!categoryId) {
      state.subCategoryId = ''
      return
    }

    const currentSubCategory = subCategories.value.find(subCategory => subCategory.value === state.subCategoryId)

    if (!currentSubCategory || currentSubCategory.categoryId !== categoryId) {
      state.subCategoryId = ''
    }
  }

  function setSubCategory(subCategoryId: string) {
    state.subCategoryId = subCategoryId

    if (!subCategoryId) {
      return
    }

    const selectedSubCategory = subCategories.value.find(subCategory => subCategory.value === subCategoryId)

    if (selectedSubCategory) {
      state.categoryId = selectedSubCategory.categoryId
    }
  }

  function setOrderType(orderType: OrderType) {
    state.orderType = orderType

    if (orderType === 'self-pickup') {
      state.deliveryQuote = null
      state.deliveryAddressDraft = ''
      state.deliveryCost = 0
    }
  }

  function initialize(response: AdminBookingFormResponse) {
    const customerNameParts = splitCustomerName(response.booking?.customerName)

    categories.value = createCategoryOptions(response)
    subCategories.value = createSubCategoryOptions(response)
    rentalPoints.value = response.rentalPoints
    extraServices.value = response.extraServices

    Object.assign(state, {
      startDate: response.booking?.startDate ?? '',
      endDate: response.booking?.endDate ?? '',
      closeDate: response.booking?.closeDate ?? '',
      orderType: response.booking?.orderType ?? 'self-pickup',
      pickupPointId: response.booking?.pickupPointId ?? '',
      deliveryAddress: response.booking?.deliveryAddress ?? '',
      deliveryCost: response.booking?.deliveryCost ?? 0,
      deliveryQuote: null,
      deliveryAddressDraft: '',
      status: response.booking?.status ?? BookingStatus.Booked,
      saleAmount: response.booking?.saleAmount ?? 0,
      totalCost: response.booking?.totalCost ?? 0,
      saleTotalCost: response.booking?.saleTotalCost ?? 0,
      deposit: response.booking?.deposit ?? 0,
      clientId: response.booking?.clientId ?? '',
      clientFullName: response.booking?.user?.fullName ?? '',
      customerFirstName: customerNameParts.customerFirstName,
      customerSurname: customerNameParts.customerSurname,
      customerPatronymic: customerNameParts.customerPatronymic,
      customerPhone: response.booking?.customerPhone ?? '',
      customerEmail: response.booking?.customerEmail ?? '',
      comment: response.booking?.comment ?? '',
      categoryId: '',
      subCategoryId: '',
      items: (response.booking?.items ?? []).map(item => ({
        productId: item.productId,
        productName: item.productName,
        productSKU: item.productSKU,
        productPhoto: item.productPhoto,
        availableQuantity: item.availableQuantity,
        quantity: item.quantity,
        dailyPrice: item.dailyPrice,
        deposit: item.deposit
      })),
      extraServiceIds: (response.booking?.extraServices ?? []).map(service => service.id),
      newExtraServices: []
    } satisfies AdminBookingFormState)
  }

  function selectUser(user: {
    uuid: string
    name: string
    surname: string | null
    patronymic: string | null
    fullName: string
    phone: string
    email: string | null
  }) {
    state.clientId = user.uuid
    state.clientFullName = user.fullName
    state.customerFirstName = user.name
    state.customerSurname = user.surname ?? ''
    state.customerPatronymic = user.patronymic ?? ''
    state.customerPhone = user.phone
    state.customerEmail = user.email ?? ''
  }

  function clearSelectedUser() {
    state.clientId = ''
    state.clientFullName = ''
    state.customerFirstName = ''
    state.customerSurname = ''
    state.customerPatronymic = ''
    state.customerPhone = ''
    state.customerEmail = ''
  }

  function addProduct(product: {
    uuid: string
    name: string
    SKU: string
    dailyPrice: number
    deposit: number
    photoURL?: string | null
    availableQuantity?: number
  }) {
    const existingItem = state.items.find(item => item.productId === product.uuid)

    if (existingItem) {
      return false
    }

    state.items.push({
      productId: product.uuid,
      productName: product.name,
      productSKU: product.SKU,
      productPhoto: product.photoURL ?? null,
      availableQuantity: product.availableQuantity ?? 0,
      quantity: 1,
      dailyPrice: product.dailyPrice,
      deposit: product.deposit
    })

    return true
  }

  function removeProduct(productId: string) {
    state.items = state.items.filter(item => item.productId !== productId)
  }

  function addNewExtraService() {
    state.newExtraServices.push({
      name: '',
      price: 0
    })
  }

  function removeNewExtraService(index: number) {
    state.newExtraServices = state.newExtraServices.filter((_, currentIndex) => currentIndex !== index)
  }

  function clear() {
    categories.value = []
    subCategories.value = []
    rentalPoints.value = []
    extraServices.value = []
    resetState()
  }

  function calculateSuggestedPricing() {
    const rentalDays = getRentalDays(state.startDate, state.endDate)

    const totals = state.items.reduce((accumulator, item) => {
      const quantity = Number(item.quantity) || 0

      return {
        itemsSubtotal: accumulator.itemsSubtotal + (item.dailyPrice * rentalDays * quantity),
        deposit: accumulator.deposit + (item.deposit * quantity)
      }
    }, {
      itemsSubtotal: 0,
      deposit: 0
    })

    const extraServicesTotal = buildExtraServicesPayload().reduce((total, service) => {
      return total + service.price
    }, 0)

    const totalCost = normalizeBookingMoney(totals.itemsSubtotal + extraServicesTotal)
    const saleAmount = normalizeBookingSalePercent(state.saleAmount)
    const saleDiscountValue = calculateBookingSaleDiscountValue(totalCost, saleAmount)
    const saleTotalCost = calculateBookingSaleTotalCost(totalCost, saleAmount)

    return {
      itemsSubtotal: totalCost,
      extraServicesTotal: normalizeBookingMoney(extraServicesTotal),
      saleAmount,
      saleDiscountValue,
      totalCost,
      saleTotalCost,
      deposit: totals.deposit
    }
  }

  function buildCreatePayload(): AdminCreateBookingDto {
    return {
      startDate: state.startDate,
      endDate: state.endDate,
      closeDate: state.closeDate || null,
      orderType: state.orderType,
      pickupPointId: state.orderType === 'self-pickup'
        ? (state.pickupPointId.trim() || null)
        : null,
      deliveryAddress: state.orderType === 'delivery'
        ? (state.deliveryQuote?.address.trim() || state.deliveryAddress.trim() || null)
        : null,
      deliveryLongitude: state.orderType === 'delivery'
        ? (state.deliveryQuote?.longitude ?? null)
        : null,
      deliveryLatitude: state.orderType === 'delivery'
        ? (state.deliveryQuote?.latitude ?? null)
        : null,
      deliveryCost: state.orderType === 'delivery'
        ? normalizeBookingMoney(state.deliveryCost)
        : 0,
      status: state.status,
      saleAmount: normalizeBookingSalePercent(state.saleAmount),
      totalCost: normalizeBookingMoney(state.totalCost),
      saleTotalCost: normalizeBookingMoney(state.saleTotalCost),
      deposit: normalizeBookingMoney(state.deposit),
      clientId: state.clientId.trim() || null,
      customerName: buildCustomerName(state) || null,
      customerPhone: state.customerPhone.trim() || null,
      customerEmail: state.customerEmail.trim() || null,
      comment: state.comment.trim() || null,
      items: state.items.map(item => ({
        productId: item.productId,
        quantity: Number(item.quantity) || 0
      })),
      extraServices: buildExtraServicesPayload()
    }
  }

  function buildUpdatePayload(
    bookingId: string,
    returnDeposit = false,
    depositComment?: string | null
  ): AdminEditBookingDto {
    return {
      ...buildCreatePayload(),
      id: bookingId,
      returnDeposit,
      depositComment
    }
  }

  return {
    state,
    categories,
    subCategories,
    subCategoryOptions,
    rentalPoints,
    extraServices,
    isSelfPickup,
    setOrderType,
    setCategory,
    setSubCategory,
    initialize,
    selectUser,
    clearSelectedUser,
    addProduct,
    removeProduct,
    addNewExtraService,
    removeNewExtraService,
    clear,
    calculateSuggestedPricing,
    buildCreatePayload,
    buildUpdatePayload
  }
})
