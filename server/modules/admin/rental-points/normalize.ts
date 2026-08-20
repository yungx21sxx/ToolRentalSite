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

export function normalizeAdminCreateRentalPointPayload(
  dto: AdminCreateRentalPointDto
): NormalizedAdminCreateRentalPointPayload {
  return {
    label: normalizeRequiredString(dto.label, 'Короткое название точки'),
    address: normalizeRequiredString(dto.address, 'Адрес точки')
  }
}

export function normalizeAdminRentalPointId(value: string | null | undefined) {
  return normalizeRequiredString(value, 'Идентификатор пункта проката')
}
