interface ProfileSchemaResult {
  email: string
  name: string
  surname: string
  patronymic: string | null
  phone: string
}

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export const profileSchema = {
  parse(body: unknown): ProfileSchemaResult {
    if (!body || typeof body !== 'object') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некорректные данные профиля.'
      })
    }

    const record = body as Record<string, unknown>
    const email = normalizeString(record.email).toLowerCase()
    const name = normalizeString(record.name)
    const surname = normalizeString(record.surname)
    const patronymic = normalizeString(record.patronymic)
    const phone = normalizeString(record.phone)

    if (!email) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Почта обязательна для заполнения.'
      })
    }

    if (!/^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(email)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некорректный формат почты.'
      })
    }

    if (!name) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Имя обязательно для заполнения.'
      })
    }

    if (!surname) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Фамилия обязательна для заполнения.'
      })
    }

    if (!phone) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Номер телефона обязателен для заполнения.'
      })
    }

    if (!/^\+7\d{10}$/.test(phone)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некорректный формат номера телефона.'
      })
    }

    return {
      email,
      name,
      surname,
      patronymic: patronymic || null,
      phone
    }
  }
}
