import type { VerifyAuthDTO } from '#shared/types/client/dto/auth.dto'
import type { AuthUserResponse, UserRoles } from '#shared/types/client/response/auth-user.response'

import { setCookie } from 'h3'
import { prisma } from '#server/shared/prisma'
import { generateToken } from '#server/utils/auth.utils'

function normalizeRole(role: string): UserRoles {
  if (role === 'Admin' || role === 'User' || role === 'Employee') {
    return role
  }

  return 'User'
}

export default defineEventHandler(async (event): Promise<AuthUserResponse> => {
  const body = await readBody<Partial<VerifyAuthDTO>>(event)
  const email = body.email?.trim()
  const code = body.code?.trim()

  if (!email || !code) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Email и код подтверждения обязательны.'
    })
  }

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'Пользователь не найден' })
  }

  const verificationCode = await prisma.emailVerificationCode.findFirst({
    where: {
      userId: user.id,
      used: false
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  if (!verificationCode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Код подтверждения не найден. Пожалуйста, запросите новый код.'
    })
  }

  const now = new Date()
  const attempts = verificationCode.attempts || 0
  const lastAttempt = verificationCode.lastAttempt || new Date(0)

  if (attempts >= 5) {
    if (now.getTime() - lastAttempt.getTime() < 60 * 1000) {
      throw createError({
        statusCode: 429,
        statusMessage:
          'Превышено количество попыток ввода кода. Пожалуйста, подождите минуту и попробуйте снова.'
      })
    } else {
      await prisma.emailVerificationCode.update({
        where: { id: verificationCode.id },
        data: {
          attempts: 0
        }
      })
    }
  }

  await prisma.emailVerificationCode.update({
    where: { id: verificationCode.id },
    data: {
      attempts: attempts + 1,
      lastAttempt: now
    }
  })

  if (verificationCode.expiresAt < now) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Срок действия кода истек. Пожалуйста, запросите новый код.'
    })
  }

  if (verificationCode.code !== code) {
    throw createError({ statusCode: 400, statusMessage: 'Неверный код подтверждения.' })
  }

  await prisma.emailVerificationCode.update({
    where: { id: verificationCode.id },
    data: { used: true }
  })

  await prisma.user.update({
    where: { id: user.id },
    data: {
      temporary: false
    }
  })

  const token = generateToken(user.id)
  setCookie(event, 'auth_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 21
  })

  return {
    id: user.id,
    name: user.name,
    surname: user.surname,
    patronymic: user.patronymic,
    email: user.email,
    phone: user.phone,
    role: normalizeRole(user.role)
  }
})
