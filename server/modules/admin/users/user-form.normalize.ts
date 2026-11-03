import type {
  NormalizedAdminEditUserPayload,
  NormalizedAdminUserPayload
} from '#server/modules/admin/users/user-form.types'
import type {
  AdminCreateUserDto,
  AdminEditUserDto,
  AdminUserClientType,
  AdminUserSource
} from '#shared/types/admin/user-crud'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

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

function normalizeEmail(value: string | null | undefined) {
  return normalizeNullableString(value)?.toLowerCase() ?? null
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)
}

function validatePhone(phone: string) {
  return /^\+7\d{10}$/.test(phone)
}

function normalizePhone(value: string | null | undefined) {
  const phone = normalizeRequiredString(value, 'Телефон')

  if (!validatePhone(phone)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректный номер телефона в формате +7XXXXXXXXXX.'
    })
  }

  return phone
}

function normalizeRole(value: UserRoles | null | undefined): UserRoles {
  if (!value) {
    return 'User'
  }

  if (value !== 'Admin' && value !== 'User' && value !== 'Employee') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указана некорректная роль пользователя.'
    })
  }

  return value
}

function normalizeSource(value: AdminUserSource | null | undefined): AdminUserSource {
  if (!value) {
    return 'Manual'
  }

  if (value !== 'Manual' && value !== 'Submit') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный источник пользователя.'
    })
  }

  return value
}

function normalizeClientType(value: AdminUserClientType | null | undefined): AdminUserClientType {
  if (!value) {
    return 'Individual'
  }

  if (value !== 'Individual' && value !== 'Legal') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный тип клиента.'
    })
  }

  return value
}

function normalizeNullableDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeNullableString(value)

  if (!normalizedValue) {
    return null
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

function normalizeAdminUserPayload(dto: AdminCreateUserDto): NormalizedAdminUserPayload {
  const email = normalizeEmail(dto.email)

  if (email && !validateEmail(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите корректную почту.'
    })
  }

  return {
    role: normalizeRole(dto.role),
    name: normalizeRequiredString(dto.name, 'Имя'),
    surname: normalizeNullableString(dto.surname),
    patronymic: normalizeNullableString(dto.patronymic),
    source: normalizeSource(dto.source),
    email,
    phone: normalizePhone(dto.phone),
    address: normalizeNullableString(dto.address),
    comment: normalizeNullableString(dto.comment),
    clientType: normalizeClientType(dto.clientType),
    birthday: normalizeNullableDate(dto.birthday, 'Дата рождения'),
    passportSeries: normalizeNullableString(dto.passportSeries),
    passportNumber: normalizeNullableString(dto.passportNumber),
    passportIssuedBy: normalizeNullableString(dto.passportIssuedBy),
    passportDepartmentCode: normalizeNullableString(dto.passportDepartmentCode),
    passportIssuedAt: normalizeNullableDate(dto.passportIssuedAt, 'Дата выдачи паспорта'),
    birthPlace: normalizeNullableString(dto.birthPlace)
  }
}

export function normalizeAdminCreateUserPayload(dto: AdminCreateUserDto): NormalizedAdminUserPayload {
  return normalizeAdminUserPayload(dto)
}

export function normalizeAdminEditUserPayload(dto: AdminEditUserDto): NormalizedAdminEditUserPayload {
  return {
    id: normalizeRequiredString(dto.id, 'Идентификатор пользователя'),
    emailVerified: dto.emailVerified,
    saleAmount: dto.saleAmount,
    ...normalizeAdminUserPayload(dto)
  }
}
