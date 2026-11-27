import type {
  AdminProductFormError,
  AdminProductFormState
} from '../types/form'

function validateRequiredText(
  value: string,
  name: keyof AdminProductFormState,
  message: string
) {
  if (value.trim()) {
    return null
  }

  return {
    name,
    message
  } satisfies AdminProductFormError
}

function validateNonNegativeInteger(
  value: number,
  name: keyof AdminProductFormState,
  message: string
) {
  if (Number.isFinite(value) && value >= 0) {
    return null
  }

  return {
    name,
    message
  } satisfies AdminProductFormError
}

export function validateAdminProductForm(formState: AdminProductFormState): AdminProductFormError[] {
  const errors: AdminProductFormError[] = []

  const nameError = validateRequiredText(
    formState.name,
    'name',
    'Название товара обязательно для заполнения'
  )
  const categoryError = validateRequiredText(
    formState.categoryId,
    'categoryId',
    'Выберите категорию'
  )
  const subCategoryError = validateRequiredText(
    formState.subCategoryId,
    'subCategoryId',
    'Выберите подкатегорию'
  )
  const purchasePriceError = validateNonNegativeInteger(
    formState.purchasePrice,
    'purchasePrice',
    'Закупочная цена должна быть неотрицательной'
  )

  for (const error of [
    nameError,
    categoryError,
    subCategoryError,
    purchasePriceError
  ]) {
    if (error) {
      errors.push(error)
    }
  }

  if (!formState.forRent && !formState.forSale) {
    errors.push({
      name: 'forSale',
      message: 'Включите аренду или продажу'
    })
  }

  if (formState.forRent) {
    if (!Number.isFinite(formState.dailyPrice) || formState.dailyPrice <= 0) {
      errors.push({
        name: 'dailyPrice',
        message: 'Укажите цену за сутки'
      })
    }

    if (!Number.isFinite(formState.deposit) || formState.deposit <= 0) {
      errors.push({
        name: 'deposit',
        message: 'Укажите залог'
      })
    }
  }

  if (formState.forSale && (!Number.isFinite(formState.salePrice) || formState.salePrice <= 0)) {
    errors.push({
      name: 'salePrice',
      message: 'Укажите цену продажи'
    })
  }

  if (!formState.rentalPoints.length) {
    errors.push({
      name: 'rentalPoints',
      message: 'Добавьте хотя бы один пункт проката'
    })

    return errors
  }

  formState.rentalPoints.forEach((rentalPoint, index) => {
    if (!rentalPoint.rentalPointId.trim()) {
      errors.push({
        name: `rentalPoints.${index}.rentalPointId`,
        message: 'У пункта проката отсутствует идентификатор'
      })
    }

    if (formState.forRent && rentalPoint.isActive) {
      if (!Number.isFinite(rentalPoint.stockQuantity) || rentalPoint.stockQuantity <= 0) {
        errors.push({
          name: `rentalPoints.${rentalPoint.rentalPointId}.stockQuantity`,
          message: `Остаток аренды для «${rentalPoint.rentalPointLabel}» должен быть больше 0`
        })
      }
    } else if (!Number.isFinite(rentalPoint.stockQuantity) || rentalPoint.stockQuantity < 0) {
      errors.push({
        name: `rentalPoints.${rentalPoint.rentalPointId}.stockQuantity`,
        message: `Остаток аренды для «${rentalPoint.rentalPointLabel}» должен быть неотрицательным`
      })
    }

    if (formState.forSale && rentalPoint.saleActive) {
      if (!Number.isFinite(rentalPoint.saleStock) || rentalPoint.saleStock <= 0) {
        errors.push({
          name: `rentalPoints.${rentalPoint.rentalPointId}.saleStock`,
          message: `Остаток продажи для «${rentalPoint.rentalPointLabel}» должен быть больше 0`
        })
      }
    } else if (!Number.isFinite(rentalPoint.saleStock) || rentalPoint.saleStock < 0) {
      errors.push({
        name: `rentalPoints.${rentalPoint.rentalPointId}.saleStock`,
        message: `Остаток продажи для «${rentalPoint.rentalPointLabel}» должен быть неотрицательным`
      })
    }
  })

  return errors
}
