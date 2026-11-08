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
  const dailyPriceError = validateNonNegativeInteger(
    formState.dailyPrice,
    'dailyPrice',
    'Цена за сутки должна быть неотрицательной'
  )
  const depositError = validateNonNegativeInteger(
    formState.deposit,
    'deposit',
    'Залог должен быть неотрицательным'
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
    dailyPriceError,
    depositError,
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

    if (!Number.isFinite(rentalPoint.stockQuantity) || rentalPoint.stockQuantity < 0) {
      errors.push({
        name: `rentalPoints.${index}.stockQuantity`,
        message: `Остаток для "${rentalPoint.rentalPointLabel}" должен быть неотрицательным`
      })
    }
  })

  return errors
}
