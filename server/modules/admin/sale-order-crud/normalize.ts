import type { AdminCreateSaleOrderDto, AdminEditSaleOrderDto } from '#shared/types/admin/sale-order-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

import { SaleOrderStatus } from '#shared/enums/sale-orders'
import { normalizeBookingSalePercent } from '#shared/utils/booking-pricing'

const allowedStatuses = new Set<SaleOrderStatus>([
  SaleOrderStatus.SiteRequest,
  SaleOrderStatus.Sold
])

export interface NormalizedSaleOrderItem {
  productId: string
  quantity: number
  price: number
}

export interface NormalizedEditSaleOrderPayload extends NormalizedCreateSaleOrderPayload {
  id: string
}

export interface NormalizedCreateSaleOrderPayload {
  orderType: OrderType
  pickupPointId: string
  deliveryAddress: string | null
  deliveryCost: number
  status: SaleOrderStatus
  clientId: string | null
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  comment: string | null
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  items: NormalizedSaleOrderItem[]
  extraServiceIds: string[]
  newExtraServices: Array<{
    name: string
    price: number
  }>
}

function normalizeNullableString(value: string | null | undefined) {
  const normalizedValue = value?.trim()

  return normalizedValue || null
}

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

function normalizeItems(items: AdminCreateSaleOrderDto['items'] | null | undefined) {
  if (!Array.isArray(items) || !items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Добавьте хотя бы один товар.'
    })
  }

  const seenProductIds = new Set<string>()

  return items.map((item, index) => {
    const productId = normalizeRequiredString(item?.productId, `Товар #${index + 1}`)
    const quantity = item?.quantity

    if (seenProductIds.has(productId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Один товар добавлен в продажу несколько раз.'
      })
    }

    seenProductIds.add(productId)

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw createError({
        statusCode: 400,
        statusMessage: `Количество товара #${index + 1} должно быть не меньше 1.`
      })
    }

    const price = Number(item?.price)

    if (!Number.isFinite(price) || price < 0) {
      throw createError({
        statusCode: 400,
        statusMessage: `Цена товара #${index + 1} должна быть неотрицательной.`
      })
    }

    return {
      productId,
      quantity,
      price: Math.round(price)
    }
  })
}

function normalizeExtraServiceIds(extraServiceIds: AdminCreateSaleOrderDto['extraServiceIds'] | null | undefined) {
  if (!Array.isArray(extraServiceIds)) {
    return []
  }

  return [...new Set(extraServiceIds.map(id => normalizeRequiredString(id, 'Доп. услуга')))]
}

function normalizeNewExtraServices(
  extraServices: AdminCreateSaleOrderDto['newExtraServices'] | null | undefined
) {
  if (!Array.isArray(extraServices)) {
    return []
  }

  const servicesByName = new Map<string, number>()

  extraServices.forEach((service, index) => {
    const name = normalizeRequiredString(service?.name, `Название доп. услуги #${index + 1}`)
    const price = Number(service?.price)

    if (!Number.isFinite(price) || price < 0) {
      throw createError({
        statusCode: 400,
        statusMessage: `Стоимость доп. услуги «${name}» должна быть неотрицательной.`
      })
    }

    servicesByName.set(name, Math.round(price))
  })

  return [...servicesByName.entries()].map(([name, price]) => ({
    name,
    price
  }))
}

export function normalizeAdminCreateSaleOrderPayload(
  dto: Partial<AdminCreateSaleOrderDto> | null | undefined
): NormalizedCreateSaleOrderPayload {
  const orderType = dto?.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const pickupPointId = normalizeNullableString(dto?.pickupPointId)
  const deliveryAddress = normalizeNullableString(dto?.deliveryAddress)
  const status = dto?.status

  if (!status || !allowedStatuses.has(status)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный статус продажи.'
    })
  }

  if (!pickupPointId) {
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

  return {
    orderType,
    pickupPointId,
    deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
    deliveryCost: orderType === 'delivery'
      ? Math.max(0, Math.round(Number(dto?.deliveryCost) || 0))
      : 0,
    status,
    clientId: normalizeNullableString(dto?.clientId),
    customerName: normalizeNullableString(dto?.customerName),
    customerPhone: normalizePhone(dto?.customerPhone),
    customerEmail: normalizeEmail(dto?.customerEmail),
    comment: normalizeNullableString(dto?.comment),
    saleAmount: Math.min(100, normalizeBookingSalePercent(dto?.saleAmount)),
    totalCost: Number(dto?.totalCost) || 0,
    saleTotalCost: Number(dto?.saleTotalCost) || 0,
    items: normalizeItems(dto?.items),
    extraServiceIds: normalizeExtraServiceIds(dto?.extraServiceIds),
    newExtraServices: normalizeNewExtraServices(dto?.newExtraServices)
  }
}

export function normalizeAdminEditSaleOrderPayload(
  dto: Partial<AdminEditSaleOrderDto> | null | undefined
): NormalizedEditSaleOrderPayload {
  return {
    id: normalizeRequiredString(dto?.id, 'Продажа'),
    ...normalizeAdminCreateSaleOrderPayload(dto)
  }
}
