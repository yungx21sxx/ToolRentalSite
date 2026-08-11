type UserRoleInput = 'User' | 'Admin'

interface RegisterSchemaResult {
  email: string
  name: string
  surname: string
  phone: string
  role?: UserRoleInput
}

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeRole(value: unknown): UserRoleInput | undefined {
  if (typeof value !== 'string') {
    return undefined
  }

  const normalizedRole = value.trim().toLowerCase()

  if (normalizedRole === 'admin') {
    return 'Admin'
  }

  if (normalizedRole === 'user') {
    return 'User'
  }

  return undefined
}

export const registerSchema = {
  parse(body: unknown): RegisterSchemaResult {
    if (!body || typeof body !== 'object') {
      throw createError({
        statusCode: 400,
        message: 'Некорректные данные регистрации.'
      })
    }

    const record = body as Record<string, unknown>
    const email = normalizeString(record.email).toLowerCase()
    const name = normalizeString(record.name)
    const surname = normalizeString(record.surname)
    const phone = normalizeString(record.phone)
    const role = normalizeRole(record.role)

    if (!email) {
      throw createError({
        statusCode: 400,
        message: 'Почта обязательна для заполнения.'
      })
    }

    if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
      throw createError({
        statusCode: 400,
        message: 'Некорректный формат почты.'
      })
    }

    if (!name) {
      throw createError({
        statusCode: 400,
        message: 'Имя обязательно для заполнения.'
      })
    }

    if (!surname) {
      throw createError({
        statusCode: 400,
        message: 'Фамилия обязательна для заполнения.'
      })
    }

    if (!phone) {
      throw createError({
        statusCode: 400,
        message: 'Номер телефона обязателен для заполнения.'
      })
    }

    if (!/^\+7\d{10}$/.test(phone)) {
      throw createError({
        statusCode: 400,
        message: 'Некорректный формат номера телефона.'
      })
    }

    return {
      email,
      name,
      surname,
      phone,
      role
    }
  }
}
