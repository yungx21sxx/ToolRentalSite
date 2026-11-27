import type {
  AdminSaleOrderFormError,
  AdminSaleOrderFormState
} from '../types/form'

function validateRequiredText(
  value: string,
  name: keyof AdminSaleOrderFormState,
  message: string
) {
  if (value.trim()) {
    return null
  }

  return {
    name,
    message
  } satisfies AdminSaleOrderFormError
}

export function validateAdminSaleOrderForm(formState: AdminSaleOrderFormState): AdminSaleOrderFormError[] {
  const errors: AdminSaleOrderFormError[] = []
  const seenProductIds = new Set<string>()
  const isSelfPickup = formState.orderType === 'self-pickup'
  const pickupPointError = validateRequiredText(
    formState.pickupPointId,
    'pickupPointId',
    'Выберите пункт выдачи'
  )
  const deliveryAddressError = isSelfPickup
    ? null
    : (
        formState.deliveryQuote
          ? null
          : formState.deliveryAddressDraft
            ? {
                name: 'deliveryAddress' as const,
                message: 'Дождитесь расчёта доставки или выберите адрес из списка'
              }
            : validateRequiredText(
                formState.deliveryAddress,
                'deliveryAddress',
                'Укажите адрес доставки'
              )
      )
  const email = formState.customerEmail.trim()
  const phone = formState.customerPhone.trim()

  for (const error of [pickupPointError, deliveryAddressError]) {
    if (error) {
      errors.push(error)
    }
  }

  if (email && !/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email.toLowerCase())) {
    errors.push({
      name: 'customerEmail',
      message: 'Укажите корректную почту клиента'
    })
  }

  if (phone && !/^\+7\d{10}$/.test(phone)) {
    errors.push({
      name: 'customerPhone',
      message: 'Телефон клиента должен быть в формате +7XXXXXXXXXX'
    })
  }

  if (!formState.items.length) {
    errors.push({
      name: 'items',
      message: 'Добавьте хотя бы один товар'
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
          message: `Товар «${item.productName}» добавлен несколько раз`
        })
      }

      seenProductIds.add(item.productId)
    }

    if (!Number.isFinite(item.quantity) || item.quantity < 1) {
      errors.push({
        name: `items.${index}.quantity`,
        message: `Количество для «${item.productName}» должно быть не меньше 1`
      })
    } else if (item.quantity > item.saleStock) {
      errors.push({
        name: `items.${index}.quantity`,
        message: `Для «${item.productName}» доступно ${item.saleStock} шт.`
      })
    }

    if (!Number.isFinite(item.salePrice) || item.salePrice < 0) {
      errors.push({
        name: `items.${index}.salePrice`,
        message: `Цена для «${item.productName}» должна быть неотрицательной`
      })
    }
  })

  if (Number.isFinite(formState.saleAmount) && formState.saleAmount > 100) {
    errors.push({
      name: 'saleAmount',
      message: 'Скидка не может быть больше 100%'
    })
  }

  if (Number.isFinite(formState.saleAmount) && formState.saleAmount < 0) {
    errors.push({
      name: 'saleAmount',
      message: 'Укажите корректную скидку'
    })
  }

  if (Number.isFinite(formState.saleTotalCost) && formState.saleTotalCost > formState.totalCost) {
    errors.push({
      name: 'saleTotalCost',
      message: 'Скидка не может быть больше суммы'
    })
  }

  formState.newExtraServices.forEach((service, index) => {
    if (!service.name.trim()) {
      errors.push({
        name: `newExtraServices.${index}.name`,
        message: 'Укажите название доп. услуги'
      })
    }

    if (!Number.isFinite(service.price) || service.price < 0) {
      errors.push({
        name: `newExtraServices.${index}.price`,
        message: 'Стоимость доп. услуги должна быть 0 или больше'
      })
    }
  })

  return errors
}
