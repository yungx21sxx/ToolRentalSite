import type {
  NormalizedAdminBookingExtraService,
  NormalizedAdminBookingItem,
  NormalizedAdminBookingPayload,
  NormalizedAdminEditBookingPayload
} from '#server/modules/admin/booking-crud/types'
import type {
  AdminCreateBookingDto,
  AdminEditBookingDto
} from '#shared/types/admin/booking-crud'

import { BookingStatus } from '#shared/enums/bookings'
import { calculateBookingSaleTotalCost } from '#shared/utils/booking-pricing'

const allowedStatuses = new Set<BookingStatus>([
  BookingStatus.SiteRequest,
  BookingStatus.InProgress,
  BookingStatus.Booked,
  BookingStatus.Cancelled,
  BookingStatus.Closed,
  BookingStatus.Overdue
])

function normalizeRequiredString(value: string | null | undefined, label: string) {
  const normalizedValue = value?.trim()

  if (!normalizedValue) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} обязательно.`
    })
  }

  return normalizedValue
}

function normalizeNullableString(value: string | null | undefined) {
  return value?.trim() || null
}

function parseRequiredDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeRequiredString(value, label)
  const parsedDate = new Date(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return {
    value: normalizedValue,
    parsed: parsedDate
  }
}

function parseNullableDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeNullableString(value)

  if (!normalizedValue) {
    return {
      value: null,
      parsed: null
    }
  }

  const parsedDate = new Date(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return {
    value: normalizedValue,
    parsed: parsedDate
  }
}

function normalizePositiveInteger(value: number | null | undefined, label: string) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указано некорректно.`
    })
  }

  return Math.max(1, Math.floor(value))
}

function normalizeNonNegativeInteger(value: number | null | undefined, label: string) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указано некорректно.`
    })
  }

  return Math.max(0, Math.floor(value))
}

function normalizePositiveDeposit(value: number | null | undefined) {
  const deposit = normalizeNonNegativeInteger(value, 'Залог')

  if (deposit < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Залог должен быть больше нуля.'
    })
  }

  return deposit
}

function normalizeSalePercent(value: number | null | undefined) {
  const saleAmount = normalizeNonNegativeInteger(value, 'Скидка')

  if (saleAmount > 100) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Скидка не может быть больше 100%.'
    })
  }

  return saleAmount
}

function normalizeItems(items: AdminCreateBookingDto['items'] | AdminEditBookingDto['items']): NormalizedAdminBookingItem[] {
  if (!Array.isArray(items) || !items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Добавьте хотя бы один товар в бронь.'
    })
  }

  const seenProductIds = new Set<string>()

  return items.map((item) => {
    const productId = normalizeRequiredString(item?.productId, 'Товар')

    if (seenProductIds.has(productId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Один и тот же товар указан несколько раз.'
      })
    }

    seenProductIds.add(productId)

    return {
      productId,
      quantity: normalizePositiveInteger(item?.quantity, 'Количество товара')
    }
  })
}

function normalizeExtraServices(
  extraServices: AdminCreateBookingDto['extraServices'] | AdminEditBookingDto['extraServices']
): NormalizedAdminBookingExtraService[] {
  if (!Array.isArray(extraServices)) {
    return []
  }

  return extraServices.map((service, index) => {
    const name = normalizeRequiredString(service?.name, `Название доп. услуги #${index + 1}`)

    return {
      name,
      price: normalizeNonNegativeInteger(service?.price, `Стоимость доп. услуги "${name}"`)
    }
  })
}

function normalizeStatus(value: BookingStatus | null | undefined) {
  if (!value || !allowedStatuses.has(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный статус брони.'
    })
  }

  return value
}

function normalizeEmail(value: string | null | undefined) {
  const email = normalizeNullableString(value)?.toLowerCase() ?? null

  if (!email) {
    return null
  }

  if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректную почту клиента.'
    })
  }

  return email
}

function normalizeCoordinate(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Координаты адреса указаны некорректно.'
    })
  }

  return value
}

function normalizePhone(value: string | null | undefined) {
  const phone = normalizeNullableString(value)

  if (!phone) {
    return null
  }

  if (!/^\+7\d{10}$/.test(phone)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Телефон клиента должен быть в формате +7XXXXXXXXXX.'
    })
  }

  return phone
}

function normalizeAdminBookingPayload(dto: AdminCreateBookingDto): NormalizedAdminBookingPayload {
  const startDate = parseRequiredDate(dto.startDate, 'Дата начала')
  const endDate = parseRequiredDate(dto.endDate, 'Дата окончания')
  const closeDate = parseNullableDate(dto.closeDate, 'Дата закрытия')
  const orderType = dto.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const pickupPointId = normalizeNullableString(dto.pickupPointId)
  const deliveryAddress = normalizeNullableString(dto.deliveryAddress)
  const deliveryLongitude = normalizeCoordinate(dto.deliveryLongitude)
  const deliveryLatitude = normalizeCoordinate(dto.deliveryLatitude)
  const deliveryCost = orderType === 'delivery'
    ? normalizeNonNegativeInteger(dto.deliveryCost, 'Стоимость доставки')
    : 0

  if (endDate.parsed <= startDate.parsed) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата окончания должна быть позже даты начала.'
    })
  }

  if (closeDate.parsed && closeDate.parsed < startDate.parsed) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата закрытия не может быть раньше даты начала.'
    })
  }

  const clientId = normalizeNullableString(dto.clientId)
  const customerName = normalizeNullableString(dto.customerName)
  const customerPhone = normalizePhone(dto.customerPhone)

  if (!clientId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Создайте клиента, чтобы оформить бронь.'
    })
  }

  if (orderType === 'self-pickup' && !pickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите пункт выдачи.'
    })
  }

  if (orderType === 'delivery' && !deliveryAddress) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите адрес доставки.'
    })
  }

  if ((deliveryLongitude === null) !== (deliveryLatitude === null)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Координаты адреса указаны некорректно.'
    })
  }

  const saleAmount = normalizeSalePercent(dto.saleAmount)
  const totalCost = normalizeNonNegativeInteger(dto.totalCost, 'Стоимость до скидки')
  const saleTotalCost = normalizeNonNegativeInteger(dto.saleTotalCost, 'Стоимость со скидкой')
  const expectedSaleTotalCost = calculateBookingSaleTotalCost(totalCost, saleAmount)
  const extraServices = normalizeExtraServices(dto.extraServices)

  if (saleTotalCost !== expectedSaleTotalCost) {
    throw createError({
      statusCode: 400,
      statusMessage: `Стоимость со скидкой должна быть ${expectedSaleTotalCost} ₽.`
    })
  }

  return {
    startDate: startDate.value,
    endDate: endDate.value,
    closeDate: closeDate.value,
    orderType,
    pickupPointId,
    deliveryAddress,
    deliveryLongitude,
    deliveryLatitude,
    deliveryCost,
    parsedStartDate: startDate.parsed,
    parsedEndDate: endDate.parsed,
    parsedCloseDate: closeDate.parsed,
    status: normalizeStatus(dto.status),
    saleAmount,
    totalCost,
    saleTotalCost,
    deposit: normalizePositiveDeposit(dto.deposit),
    clientId,
    customerName,
    customerPhone,
    customerEmail: normalizeEmail(dto.customerEmail),
    comment: normalizeNullableString(dto.comment),
    items: normalizeItems(dto.items),
    extraServices
  }
}

export function normalizeAdminCreateBookingPayload(dto: AdminCreateBookingDto): NormalizedAdminBookingPayload {
  return normalizeAdminBookingPayload(dto)
}

export function normalizeAdminEditBookingPayload(dto: AdminEditBookingDto): NormalizedAdminEditBookingPayload {
  return {
    id: normalizeRequiredString(dto.id, 'Идентификатор брони'),
    returnDeposit: dto.returnDeposit === true,
    depositComment: dto.depositComment === undefined
      ? undefined
      : normalizeNullableString(dto.depositComment),
    ...normalizeAdminBookingPayload(dto)
  }
}
