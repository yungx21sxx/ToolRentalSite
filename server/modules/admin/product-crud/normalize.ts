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
      isActive: Boolean(rentalPoint?.isActive),
      saleStock: normalizeNonNegativeInteger(rentalPoint?.saleStock, 'Остаток продажи на точке'),
      saleActive: Boolean(rentalPoint?.saleActive)
    }
  })
}

const TRANSLIT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya'
}

function slugify(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .split('')
    .map(char => TRANSLIT[char] ?? char)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug || 'tovar'
}

function activeSaleStock(rentalPoints: NormalizedAdminProductRentalPoint[]) {
  return rentalPoints.reduce((total, rentalPoint) => {
    if (!rentalPoint.saleActive) {
      return total
    }

    return total + rentalPoint.saleStock
  }, 0)
}

function normalizeSaleFields(dto: AdminCreateProductDto) {
  const forRent = dto.forRent !== false
  const forSale = Boolean(dto.forSale)
  const salePrice = normalizeNonNegativeInteger(dto.salePrice ?? 0, 'Цена продажи')
  const requestedSlug = dto.slug?.trim().toLowerCase() || ''
  const slug = forSale ? (requestedSlug || slugify(dto.name ?? '')) : (requestedSlug || null)

  if (!forRent && !forSale) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Товар должен быть доступен для аренды или продажи.'
    })
  }

  if (forSale && salePrice <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите цену продажи.'
    })
  }

  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Адрес карточки продажи может содержать только латиницу, цифры и дефис.'
    })
  }

  return { forRent, forSale, salePrice, slug }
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
  const rentalPoints = normalizeRentalPoints(dto.rentalPoints)

  return {
    name: normalizeRequiredString(dto.name, 'Название товара'),
    SKU: normalizeNullableString(dto.SKU),
    InventoryNumber: normalizeNullableString(dto.InventoryNumber),
    subCategoryId: normalizeRequiredString(dto.subCategoryId, 'Подкатегория'),
    descriptionHTML: normalizeNullableString(dto.descriptionHTML),
    deposit: normalizeNonNegativeInteger(dto.deposit, 'Залог'),
    dailyPrice: normalizeNonNegativeInteger(dto.dailyPrice, 'Стоимость аренды за сутки'),
    purchasePrice: normalizeNonNegativeInteger(dto.purchasePrice, 'Закупочная цена'),
    ...normalizeSaleFields(dto),
    saleStock: activeSaleStock(rentalPoints),
    rentalPoints,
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
