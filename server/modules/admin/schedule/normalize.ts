import type {
  NormalizedEditEmployeePayload,
  NormalizedEditShiftPayload,
  NormalizedEmployeePayload,
  NormalizedScheduleWeekQuery,
  NormalizedShiftPayload
} from '#server/modules/admin/schedule/types'
import type {
  AdminCreateEmployeeDto,
  AdminCreateShiftDto,
  AdminEditEmployeeDto,
  AdminEditShiftDto
} from '#shared/types/admin/dto/schedule.dto'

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

function normalizeBoolean(value: boolean | null | undefined, label: string) {
  if (typeof value !== 'boolean') {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return value
}

function normalizeIdList(value: string[] | null | undefined) {
  if (!Array.isArray(value) || !value.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите хотя бы один пункт проката.'
    })
  }

  const ids = value.map((item) => {
    if (typeof item !== 'string' || !item.trim()) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Пункт проката указан некорректно.'
      })
    }

    return item.trim()
  })

  return [...new Set(ids)]
}

function normalizeDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата указана некорректно.'
    })
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата указана некорректно.'
    })
  }

  return date
}

function normalizeDateTime(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeRequiredString(value, label)
  const date = new Date(normalizedValue)

  if (Number.isNaN(date.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указано некорректно.`
    })
  }

  return date
}

function normalizeEmployeeFields(dto: {
  isActive?: boolean | null
  rentalPointIds?: string[] | null
}) {
  return {
    isActive: normalizeBoolean(dto?.isActive, 'Активность'),
    rentalPointIds: normalizeIdList(dto?.rentalPointIds)
  }
}

export function normalizeAdminCreateEmployeePayload(
  dto: AdminCreateEmployeeDto
): NormalizedEmployeePayload {
  return {
    userId: normalizeRequiredString(dto?.userId, 'Пользователь'),
    ...normalizeEmployeeFields(dto)
  }
}

export function normalizeAdminEditEmployeePayload(
  dto: AdminEditEmployeeDto
): NormalizedEditEmployeePayload {
  return {
    id: normalizeRequiredString(dto?.id, 'Сотрудник'),
    ...normalizeEmployeeFields(dto)
  }
}

function normalizeShiftPayload(dto: AdminCreateShiftDto): NormalizedShiftPayload {
  const startsAt = normalizeDateTime(dto?.startsAt, 'Начало смены')
  const endsAt = normalizeDateTime(dto?.endsAt, 'Конец смены')

  if (endsAt.getTime() <= startsAt.getTime()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Конец смены должен быть позже начала.'
    })
  }

  return {
    employeeId: normalizeRequiredString(dto?.employeeId, 'Сотрудник'),
    rentalPointId: normalizeRequiredString(dto?.rentalPointId, 'Пункт проката'),
    startsAt,
    endsAt
  }
}

export function normalizeAdminCreateShiftPayload(
  dto: AdminCreateShiftDto
): NormalizedShiftPayload {
  return normalizeShiftPayload(dto)
}

export function normalizeAdminEditShiftPayload(
  dto: AdminEditShiftDto
): NormalizedEditShiftPayload {
  return {
    id: normalizeRequiredString(dto?.id, 'Смена'),
    ...normalizeShiftPayload(dto)
  }
}

export function normalizeScheduleWeekQuery(query: Record<string, unknown>): NormalizedScheduleWeekQuery {
  const fromValue = typeof query.from === 'string'
    ? query.from
    : Array.isArray(query.from) && typeof query.from[0] === 'string'
      ? query.from[0]
      : ''
  const pointValue = typeof query.rentalPointId === 'string'
    ? query.rentalPointId.trim()
    : Array.isArray(query.rentalPointId) && typeof query.rentalPointId[0] === 'string'
      ? query.rentalPointId[0].trim()
      : ''

  return {
    from: fromValue ? normalizeDateOnly(fromValue) : new Date(),
    rentalPointId: pointValue || null
  }
}
