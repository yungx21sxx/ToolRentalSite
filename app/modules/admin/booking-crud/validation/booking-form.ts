import {
  calculateBookingSaleDiscountValue,
  calculateBookingSaleTotalCost
} from '#shared/utils/booking-pricing'
import type {
  AdminBookingFormError,
  AdminBookingFormState
} from '../types/form'

const ONE_DAY_IN_MS = 1000 * 60 * 60 * 24

function validateRequiredText(
  value: string,
  name: keyof AdminBookingFormState,
  message: string
) {
  if (value.trim()) {
    return null
  }

  return {
    name,
    message
  } satisfies AdminBookingFormError
}

function validateOptionalEmail(value: string) {
  if (!value.trim()) {
    return null
  }

  if (/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value.trim().toLowerCase())) {
    return null
  }

  return {
    name: 'customerEmail',
    message: 'Укажите корректную почту клиента'
  } satisfies AdminBookingFormError
}

function validateNonNegativeNumber(
  value: number,
  name: keyof AdminBookingFormState,
  message: string
) {
  if (Number.isFinite(value) && value >= 0) {
    return null
  }

  return {
    name,
    message
  } satisfies AdminBookingFormError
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

export function validateAdminBookingForm(formState: AdminBookingFormState): AdminBookingFormError[] {
  const errors: AdminBookingFormError[] = []
  const seenProductIds = new Set<string>()
  const isSelfPickup = formState.orderType === 'self-pickup'
  const rentalDays = getRentalDays(formState.startDate, formState.endDate)
  const itemsSubtotal = formState.items.reduce((total, item) => {
    const quantity = Number(item.quantity) || 0

    return total + (item.dailyPrice * rentalDays * quantity)
  }, 0)
  const extraServicesTotal = formState.extraServices.reduce((total, service) => {
    return total + (Number(service.price) || 0)
  }, 0)
  const expectedSaleTotalCost = calculateBookingSaleTotalCost(
    formState.totalCost,
    formState.saleAmount
  )

  const startDateError = validateRequiredText(
    formState.startDate,
    'startDate',
    'Укажите дату начала аренды'
  )
  const endDateError = validateRequiredText(
    formState.endDate,
    'endDate',
    'Укажите дату окончания аренды'
  )
  const pickupPointError = isSelfPickup
    ? validateRequiredText(
        formState.pickupPointId,
        'pickupPointId',
        'Выберите пункт выдачи'
      )
    : null
  const deliveryAddressError = !isSelfPickup
    ? validateRequiredText(
        formState.deliveryAddress,
        'deliveryAddress',
        'Укажите адрес доставки'
      )
    : null

  for (const error of [
    validateNonNegativeNumber(
      formState.saleAmount,
      'saleAmount',
      'Укажите корректную скидку'
    ),
    startDateError,
    endDateError,
    pickupPointError,
    deliveryAddressError,
    validateNonNegativeNumber(
      formState.totalCost,
      'totalCost',
      'Укажите корректную стоимость до скидки'
    ),
    validateNonNegativeNumber(
      formState.saleTotalCost,
      'saleTotalCost',
      'Укажите корректную стоимость со скидкой'
    ),
    validateNonNegativeNumber(
      formState.deposit,
      'deposit',
      'Укажите корректный залог'
    ),
    validateOptionalEmail(formState.customerEmail)
  ]) {
    if (error) {
      errors.push(error)
    }
  }

  if (
    Number.isFinite(formState.saleAmount)
    && formState.saleAmount > 100
  ) {
    errors.push({
      name: 'saleAmount',
      message: 'Скидка не может быть больше 100%'
    })
  }

  if (
    Number.isFinite(formState.totalCost)
    && formState.totalCost !== (itemsSubtotal + extraServicesTotal)
  ) {
    errors.push({
      name: 'totalCost',
      message: `Стоимость до скидки должна быть ${itemsSubtotal + extraServicesTotal} ₽ по выбранным товарам и доп. услугам`
    })
  }

  if (
    Number.isFinite(formState.saleTotalCost)
    && formState.saleTotalCost !== expectedSaleTotalCost
  ) {
    const discountValue = calculateBookingSaleDiscountValue(
      formState.totalCost,
      formState.saleAmount
    )

    errors.push({
      name: 'saleTotalCost',
      message: `Стоимость со скидкой должна быть ${expectedSaleTotalCost} ₽ при скидке ${formState.saleAmount}% (${discountValue} ₽)`
    })
  }

  if (!formState.clientId.trim()) {
    const customerFirstNameError = validateRequiredText(
      formState.customerFirstName,
      'customerFirstName',
      'Укажите имя клиента или выберите пользователя'
    )
    const customerSurnameError = validateRequiredText(
      formState.customerSurname,
      'customerSurname',
      'Укажите фамилию клиента или выберите пользователя'
    )
    const customerPhoneError = validateRequiredText(
      formState.customerPhone,
      'customerPhone',
      'Укажите телефон клиента или выберите пользователя'
    )

    for (const error of [customerFirstNameError, customerSurnameError, customerPhoneError]) {
      if (error) {
        errors.push(error)
      }
    }
  }

  if (formState.startDate && formState.endDate) {
    const startDate = new Date(formState.startDate)
    const endDate = new Date(formState.endDate)

    if (endDate <= startDate) {
      errors.push({
        name: 'endDate',
        message: 'Дата окончания должна быть позже даты начала'
      })
    }
  }

  if (formState.closeDate && formState.startDate) {
    const closeDate = new Date(formState.closeDate)
    const startDate = new Date(formState.startDate)

    if (closeDate < startDate) {
      errors.push({
        name: 'closeDate',
        message: 'Дата закрытия не может быть раньше даты начала'
      })
    }
  }

  if (!formState.items.length) {
    errors.push({
      name: 'items',
      message: 'Добавьте хотя бы один товар в бронь'
    })
  }

  formState.items.forEach((item, index) => {
    if (!item.productId.trim()) {
      errors.push({
        name: `items.${index}.productId`,
        message: 'У выбранного товара отсутствует идентификатор'
      })
    }

    if (item.productId.trim()) {
      if (seenProductIds.has(item.productId)) {
        errors.push({
          name: `items.${index}.productId`,
          message: `Товар "${item.productName}" добавлен в бронь несколько раз`
        })
      }

      seenProductIds.add(item.productId)
    }

    if (!Number.isFinite(item.quantity) || item.quantity < 1) {
      errors.push({
        name: `items.${index}.quantity`,
        message: `Количество для "${item.productName}" должно быть не меньше 1`
      })
    }
  })

  formState.extraServices.forEach((service, index) => {
    if (!service.name.trim()) {
      errors.push({
        name: `extraServices.${index}.name`,
        message: 'Укажите название доп. услуги'
      })
    }

    if (!Number.isFinite(service.price) || service.price < 0) {
      errors.push({
        name: `extraServices.${index}.price`,
        message: 'Стоимость доп. услуги должна быть 0 или больше'
      })
    }
  })

  return errors
}
