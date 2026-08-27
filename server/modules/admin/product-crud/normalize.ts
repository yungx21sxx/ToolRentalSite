import type {
  NormalizedAdminEditProductPayload,
  NormalizedAdminProductPayload,
  NormalizedAdminProductRentalPoint
} from '#server/modules/admin/product-crud/types'
import type {
  AdminCreateProductDto,
  AdminEditProductDto
} from '#shared/types/admin/product-crud'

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

function normalizeNonNegativeInteger(value: number | null | undefined, label: string) {
  if (!Number.isFinite(value) || value === null || value === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указано некорректно.`
    })
  }

  return Math.max(0, Math.floor(value))
}

function normalizeRentalPoints(
  rentalPoints: AdminCreateProductDto['rentalPoints'] | AdminEditProductDto['rentalPoints']
): NormalizedAdminProductRentalPoint[] {
  if (!Array.isArray(rentalPoints) || !rentalPoints.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите наличие по пунктам проката.'
    })
  }

  const seenRentalPointIds = new Set<string>()

  return rentalPoints.map((rentalPoint) => {
    const rentalPointId = normalizeRequiredString(rentalPoint?.rentalPointId, 'Пункт проката')

    if (seenRentalPointIds.has(rentalPointId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Один и тот же пункт проката указан несколько раз.'
      })
    }

    seenRentalPointIds.add(rentalPointId)

    return {
      rentalPointId,
      stockQuantity: normalizeNonNegativeInteger(rentalPoint?.stockQuantity, 'Количество на точке'),
      isActive: Boolean(rentalPoint?.isActive)
    }
  })
}

function normalizePhotos(
  photos: AdminCreateProductDto['photos'] | AdminEditProductDto['photos']
) {
  if (!Array.isArray(photos)) {
    return []
  }

  const seenPhotoIds = new Set<string>()

  return photos.map((photo, index) => {
    const id = normalizeRequiredString(photo?.id, 'Фотография')

    if (seenPhotoIds.has(id)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Одна и та же фотография указана несколько раз.'
      })
    }

    seenPhotoIds.add(id)

    return {
      id,
      urlMin: normalizeRequiredString(photo?.urlMin, 'Миниатюра фотографии'),
      urlFull: normalizeRequiredString(photo?.urlFull, 'Исходная фотография'),
      rotation: normalizeNonNegativeInteger(photo?.rotation, 'Поворот фотографии'),
      position: normalizeNonNegativeInteger(photo?.position ?? index, 'Позиция фотографии')
    }
  })
}

export function normalizeAdminCreateProductPayload(
  dto: AdminCreateProductDto
): NormalizedAdminProductPayload {
  return {
    name: normalizeRequiredString(dto.name, 'Название товара'),
    SKU: normalizeRequiredString(dto.SKU, 'Артикул'),
    InventoryNumber: normalizeNonNegativeInteger(dto.InventoryNumber, 'Инвентарный номер'),
    subCategoryId: normalizeRequiredString(dto.subCategoryId, 'Подкатегория'),
    descriptionHTML: normalizeNullableString(dto.descriptionHTML),
    deposit: normalizeNonNegativeInteger(dto.deposit, 'Залог'),
    dailyPrice: normalizeNonNegativeInteger(dto.dailyPrice, 'Стоимость аренды за сутки'),
    purchasePrice: normalizeNonNegativeInteger(dto.purchasePrice, 'Закупочная цена'),
    rentalPoints: normalizeRentalPoints(dto.rentalPoints),
    photos: normalizePhotos(dto.photos)
  }
}

export function normalizeAdminEditProductPayload(
  dto: AdminEditProductDto
): NormalizedAdminEditProductPayload {
  return {
    id: normalizeRequiredString(dto.id, 'Идентификатор товара'),
    ...normalizeAdminCreateProductPayload(dto)
  }
}
