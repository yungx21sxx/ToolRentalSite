import type { NormalizedAdminCreateRentalPointPayload } from '#server/modules/admin/rental-points/types'
import type { AdminCreateRentalPointDto } from '#shared/types/admin/rental-point-crud'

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

function normalizeCoordinate(
  value: number | null | undefined,
  label: string,
  min: number,
  max: number
) {
  if (value === null || value === undefined) {
    return null
  }

  if (!Number.isFinite(value) || value < min || value > max) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return value
}

export function normalizeAdminCreateRentalPointPayload(
  dto: AdminCreateRentalPointDto
): NormalizedAdminCreateRentalPointPayload {
  const lat = normalizeCoordinate(dto?.lat, 'Широта', -90, 90)
  const lng = normalizeCoordinate(dto?.lng, 'Долгота', -180, 180)

  if ((lat === null) !== (lng === null)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите широту и долготу вместе.'
    })
  }

  return {
    label: normalizeRequiredString(dto?.label, 'Короткое название точки'),
    address: normalizeRequiredString(dto?.address, 'Адрес точки'),
    lat,
    lng
  }
}

export function normalizeAdminRentalPointId(value: string | null | undefined) {
  return normalizeRequiredString(value, 'Идентификатор пункта проката')
}
