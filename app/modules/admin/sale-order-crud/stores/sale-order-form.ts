import type { AdminCreateSaleOrderDto, AdminEditSaleOrderDto, AdminSaleOrderExtraServiceOption, AdminSaleOrderFormOrder, AdminSaleOrderRentalPointOption } from '#shared/types/admin/sale-order-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { AdminSaleOrderFormState } from '../types/form'

import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { SaleOrderStatus } from '#shared/enums/sale-orders'
import {
  calculateBookingSaleDiscountValue,
  calculateBookingSaleTotalCost,
  normalizeBookingMoney,
  normalizeBookingSalePercent
} from '#shared/utils/booking-pricing'

function createEmptyState(): AdminSaleOrderFormState {
  return {
    orderType: 'self-pickup',
    pickupPointId: '',
    deliveryAddress: '',
    deliveryCost: 0,
    deliveryQuote: null,
    deliveryAddressDraft: '',
    status: SaleOrderStatus.Sold,
    clientId: '',
    clientFullName: '',
    customerFirstName: '',
    customerSurname: '',
    customerPatronymic: '',
    customerPhone: '',
    customerEmail: '',
    comment: '',
    saleAmount: 0,
    totalCost: 0,
    saleTotalCost: 0,
    items: [],
    extraServiceIds: [],
    newExtraServices: []
  }
}

function buildCustomerName(state: AdminSaleOrderFormState) {
  return [
    state.customerFirstName.trim(),
    state.customerSurname.trim(),
    state.customerPatronymic.trim()
  ].filter(Boolean).join(' ')
}

export const useAdminSaleOrderFormStore = defineStore('admin-sale-order-form', () => {
  const state = reactive<AdminSaleOrderFormState>(createEmptyState())
  const rentalPoints = ref<AdminSaleOrderRentalPointOption[]>([])
  const extraServices = ref<AdminSaleOrderExtraServiceOption[]>([])
  let savedPickupPointId = ''
  let savedQuantities = new Map<string, number>()

  const isSelfPickup = computed(() => state.orderType === 'self-pickup')
  const itemsTotal = computed(() => {
    return state.items.reduce((total, item) => {
      return total + (item.salePrice * (Number(item.quantity) || 0))
    }, 0)
  })
  const extraServicesTotal = computed(() => {
    const selectedIds = new Set(state.extraServiceIds)
    const newPricesByName = new Map<string, number>()

    for (const service of state.newExtraServices) {
      const name = service.name.trim()

      if (!name) {
        continue
      }

      newPricesByName.set(name, Number(service.price) || 0)
    }

    const selectedTotal = extraServices.value.reduce((total, service) => {
      if (!selectedIds.has(service.id) || newPricesByName.has(service.name)) {
        return total
      }

      return total + service.price
    }, 0)

    return selectedTotal + [...newPricesByName.values()].reduce((total, price) => total + price, 0)
  })
  const orderTotal = computed(() => itemsTotal.value + extraServicesTotal.value)

  function setRentalPoints(points: AdminSaleOrderRentalPointOption[]) {
    rentalPoints.value = points
  }

  function setExtraServices(services: AdminSaleOrderExtraServiceOption[]) {
    extraServices.value = services
  }

  function calculateSuggestedPricing() {
    const totalCost = normalizeBookingMoney(itemsTotal.value + extraServicesTotal.value)
    const saleAmount = normalizeBookingSalePercent(state.saleAmount)
    const saleDiscountValue = calculateBookingSaleDiscountValue(totalCost, saleAmount)
    const saleTotalCost = calculateBookingSaleTotalCost(totalCost, saleAmount)

    return {
      totalCost,
      saleAmount,
      saleDiscountValue,
      saleTotalCost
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
  }

  function reservedQuantity(productId: string) {
    if (state.pickupPointId !== savedPickupPointId) {
      return 0
    }

    return savedQuantities.get(productId) ?? 0
  }

  function stockWithReservation(productId: string, pointStock: number) {
    return pointStock + reservedQuantity(productId)
  }

  function salePointsWithReservation(
    productId: string,
    points: AdminSaleOrderFormState['items'][number]['salePoints']
  ) {
    return points.map(point => ({
      ...point,
      saleStock: point.saleStock + (
        point.rentalPointId === savedPickupPointId
          ? (savedQuantities.get(productId) ?? 0)
          : 0
      )
    }))
  }

  function addProduct(product: {
    uuid: string
    name: string
    SKU: string
    salePrice: number
    saleStock: number
    salePoints?: AdminSaleOrderFormState['items'][number]['salePoints']
  }) {
    const saleStock = stockWithReservation(product.uuid, product.saleStock)
    const salePoints = salePointsWithReservation(product.uuid, product.salePoints ?? [])

    if (saleStock < 1) {
      return 'empty'
    }

    const existing = state.items.find(item => item.productId === product.uuid)

    if (existing) {
      existing.saleStock = saleStock
      existing.salePoints = salePoints

      if (existing.quantity >= saleStock) {
        return 'limit'
      }

      existing.quantity += 1
      return 'added'
    }

    state.items.push({
      productId: product.uuid,
      productName: product.name,
      productSKU: product.SKU,
      quantity: 1,
      salePrice: product.salePrice,
      saleStock,
      salePoints
    })

    return 'added'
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

  function buildCreatePayload(): AdminCreateSaleOrderDto {
    return {
      orderType: state.orderType,
      pickupPointId: state.pickupPointId.trim() || null,
      deliveryAddress: state.orderType === 'delivery'
        ? (state.deliveryQuote?.address.trim() || state.deliveryAddress.trim() || null)
        : null,
      deliveryCost: state.orderType === 'delivery'
        ? normalizeBookingMoney(state.deliveryCost)
        : 0,
      status: state.status,
      clientId: state.clientId.trim() || null,
      customerName: buildCustomerName(state) || null,
      customerPhone: state.customerPhone.trim() || null,
      customerEmail: state.customerEmail.trim() || null,
      comment: state.comment.trim() || null,
      saleAmount: normalizeBookingSalePercent(state.saleAmount),
      totalCost: normalizeBookingMoney(state.totalCost),
      saleTotalCost: normalizeBookingMoney(state.saleTotalCost),
      items: state.items.map(item => ({
        productId: item.productId,
        quantity: Number(item.quantity) || 0,
        price: Math.round(Number(item.salePrice) || 0)
      })),
      extraServiceIds: [...new Set(state.extraServiceIds)],
      newExtraServices: state.newExtraServices.map(service => ({
        name: service.name.trim(),
        price: Math.round(Number(service.price) || 0)
      }))
    }
  }

  function applyPointStocks(stocks: Array<{ productId: string, saleStock: number }>) {
    const stocksByProduct = new Map(stocks.map(stock => [stock.productId, stock.saleStock]))

    for (const item of state.items) {
      item.saleStock = stockWithReservation(item.productId, stocksByProduct.get(item.productId) ?? 0)

      if (item.saleStock >= 1 && item.quantity > item.saleStock) {
        item.quantity = item.saleStock
      }
    }
  }

  function hydrate(order: AdminSaleOrderFormOrder) {
    savedPickupPointId = order.pickupPointId
    savedQuantities = new Map(order.items.map(item => [item.productId, item.quantity]))

    Object.assign(state, {
      orderType: order.orderType,
      pickupPointId: order.pickupPointId,
      deliveryAddress: order.deliveryAddress,
      deliveryCost: order.deliveryCost,
      deliveryQuote: null,
      deliveryAddressDraft: '',
      status: order.status,
      clientId: order.clientId,
      clientFullName: order.clientFullName,
      customerFirstName: order.customerFirstName,
      customerSurname: order.customerSurname,
      customerPatronymic: order.customerPatronymic,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      comment: order.comment,
      saleAmount: order.saleAmount,
      totalCost: order.totalCost,
      saleTotalCost: order.saleTotalCost,
      items: order.items.map(item => ({
        ...item,
        saleStock: item.saleStock + item.quantity,
        salePoints: (item.salePoints ?? []).map(point => ({
          ...point,
          saleStock: point.saleStock + (point.rentalPointId === order.pickupPointId ? item.quantity : 0)
        }))
      })),
      extraServiceIds: [...order.extraServiceIds],
      newExtraServices: []
    })
  }

  function buildUpdatePayload(saleOrderId: string): AdminEditSaleOrderDto {
    return {
      id: saleOrderId,
      ...buildCreatePayload()
    }
  }

  function clear() {
    rentalPoints.value = []
    extraServices.value = []
    savedPickupPointId = ''
    savedQuantities = new Map()
    Object.assign(state, createEmptyState())
  }

  return {
    state,
    rentalPoints,
    extraServices,
    isSelfPickup,
    itemsTotal,
    extraServicesTotal,
    orderTotal,
    setRentalPoints,
    setExtraServices,
    setOrderType,
    selectUser,
    clearSelectedUser,
    addProduct,
    applyPointStocks,
    removeProduct,
    addNewExtraService,
    removeNewExtraService,
    buildCreatePayload,
    buildUpdatePayload,
    hydrate,
    calculateSuggestedPricing,
    clear
  }
})
