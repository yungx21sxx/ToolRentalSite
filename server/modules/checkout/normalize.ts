import type { NormalizedCheckoutPayload } from '#server/modules/checkout/types'
import type { CheckoutDto } from '#shared/types/client/dto/checkout.dto'

function normalizePositiveInteger(value: number | undefined, fallback: number) {
  if (!Number.isFinite(value) || value === undefined) {
    return fallback
  }

  return Math.max(1, Math.floor(value))
}

function normalizeNullableString(value: string | null | undefined) {
  return value?.trim() || null
}

export function normalizeOptionalCoordinate(value: number | null | undefined) {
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

function parseRequiredDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeNullableString(value)

  if (!normalizedValue) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} обязательна.`
    })
  }

  const parsedDate = new Date(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return parsedDate
}

function normalizeEmail(value: string | null | undefined) {
  return normalizeNullableString(value)?.toLowerCase() ?? null
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)
}

function validatePhone(phone: string) {
  return /^\+7\d{10}$/.test(phone)
}

export function buildCustomerName(name: string, surname: string | null) {
  return [name, surname].filter(Boolean).join(' ').trim() || null
}

export function normalizeCheckoutPayload(dto: CheckoutDto): NormalizedCheckoutPayload {
  const orderType = dto.orderType === 'delivery' ? 'delivery' : 'self-pickup'
  const name = normalizeNullableString(dto.name)
  const surname = normalizeNullableString(dto.surname)
  const email = normalizeEmail(dto.email)
  const phone = normalizeNullableString(dto.phone)
  const comment = normalizeNullableString(dto.comment)
  const rentalPointId = normalizeNullableString(dto.rentalPointId)
  const deliveryAddress = normalizeNullableString(dto.deliveryAddress)
  const deliveryLongitude = normalizeOptionalCoordinate(dto.deliveryLongitude)
  const deliveryLatitude = normalizeOptionalCoordinate(dto.deliveryLatitude)
  const parsedStartDate = parseRequiredDate(dto.startDate, 'Дата начала аренды')
  const parsedEndDate = parseRequiredDate(dto.endDate, 'Дата окончания аренды')

  if (!name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Имя обязательно для оформления заявки.'
    })
  }

  if (!email || !validateEmail(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректную почту для оформления заявки.'
    })
  }

  if (!phone || !validatePhone(phone)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректный номер телефона в формате +7XXXXXXXXXX.'
    })
  }

  if (orderType === 'self-pickup' && !rentalPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите пункт проката перед оформлением заявки.'
    })
  }

  if (
    orderType === 'delivery'
    && (
      !deliveryAddress
      || deliveryLongitude === null
      || deliveryLatitude === null
    )
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите адрес доставки перед оформлением заявки.'
    })
  }

  if (parsedEndDate <= parsedStartDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата окончания аренды должна быть позже даты начала.'
    })
  }

  const aggregatedItems = new Map<string, number>()

  for (const item of dto.items ?? []) {
    const uuid = item.uuid?.trim()

    if (!uuid) {
      continue
    }

    aggregatedItems.set(
      uuid,
      (aggregatedItems.get(uuid) ?? 0) + normalizePositiveInteger(item.amount, 1)
    )
  }

  const items = Array.from(aggregatedItems.entries()).map(([uuid, amount]) => ({
    uuid,
    amount
  }))

  if (!items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Корзина пуста. Добавьте товары перед оформлением заявки.'
    })
  }

  return {
    items,
    orderType,
    rentalPointId,
    deliveryAddress,
    deliveryLongitude,
    deliveryLatitude,
    parsedStartDate,
    parsedEndDate,
    name,
    surname,
    email,
    phone,
    comment
  }
}
