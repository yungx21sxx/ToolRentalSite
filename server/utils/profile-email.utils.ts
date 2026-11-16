import type { AuthUserResponse, UserRoles } from '#shared/types/client/response/auth-user.response'

import jwt from 'jsonwebtoken'

import { prisma } from '#server/shared/prisma'
import { getJwtSecret } from '#server/utils/auth.utils'
import { generateVerificationCode, sendEmailVerificationCode } from '#server/utils/mail.utils'

const EMAIL_CHANGE_PURPOSE = 'email-change'

interface EmailChangePayload {
  purpose: typeof EMAIL_CHANGE_PURPOSE
  userId: string
  email: string
  codeId: number
}

interface ProfileUserRecord {
  id: string
  name: string
  surname: string | null
  patronymic: string | null
  email: string | null
  phone: string
  role: string
}

function normalizeRole(role: string): UserRoles {
  if (role === 'Admin' || role === 'User' || role === 'Employee') {
    return role
  }

  return 'User'
}

export function toAuthUser(user: ProfileUserRecord): AuthUserResponse {
  return {
    id: user.id,
    name: user.name,
    surname: user.surname,
    patronymic: user.patronymic,
    email: user.email,
    phone: user.phone,
    role: normalizeRole(user.role)
  }
}

function signEmailChangeToken(payload: Omit<EmailChangePayload, 'purpose'>) {
  return jwt.sign({
    ...payload,
    purpose: EMAIL_CHANGE_PURPOSE
  }, getJwtSecret(), { expiresIn: '15m' })
}

export function readEmailChangeToken(token: string, userId: string) {
  try {
    const decoded = jwt.verify(token, getJwtSecret())

    if (!decoded || typeof decoded !== 'object') {
      throw new Error('invalid')
    }

    const payload = decoded as Partial<EmailChangePayload>
    const codeId = Number(payload.codeId)

    if (
      payload.purpose !== EMAIL_CHANGE_PURPOSE
      || payload.userId !== userId
      || !payload.email
      || !Number.isInteger(codeId)
    ) {
      throw new Error('invalid')
    }

    return {
      userId,
      email: payload.email.trim().toLowerCase(),
      codeId
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    throw createError({
      statusCode: 400,
      statusMessage: 'Срок подтверждения почты истёк. Запросите код ещё раз.'
    })
  }
}

async function assertEmailAvailable(email: string, userId: string) {
  const owner = await prisma.user.findUnique({ where: { email } })

  if (owner && owner.id !== userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Пользователь с таким email уже существует.'
    })
  }
}

export async function issueEmailChangeCode(userId: string, email: string) {
  await assertEmailAvailable(email, userId)

  const code = await generateVerificationCode(userId)
  const verification = await prisma.emailVerificationCode.findFirst({
    where: {
      userId,
      code,
      used: false
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  if (!verification) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Не удалось создать код подтверждения.'
    })
  }

  try {
    await sendEmailVerificationCode(email, code)
  } catch {
    await prisma.emailVerificationCode.delete({ where: { id: verification.id } })
    throw createError({
      statusCode: 500,
      statusMessage: 'Не удалось отправить код подтверждения. Попробуйте позже.'
    })
  }

  return {
    email,
    token: signEmailChangeToken({
      userId,
      email,
      codeId: verification.id
    })
  }
}

export async function consumeVerificationCode(codeId: number, userId: string, code: string) {
  const verificationCode = await prisma.emailVerificationCode.findFirst({
    where: {
      id: codeId,
      userId,
      used: false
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
        statusMessage: 'Превышено количество попыток ввода кода. Пожалуйста, подождите минуту и попробуйте снова.'
      })
    }

    await prisma.emailVerificationCode.update({
      where: { id: verificationCode.id },
      data: {
        attempts: 0
      }
    })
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
    throw createError({
      statusCode: 400,
      statusMessage: 'Неверный код подтверждения.'
    })
  }

  await prisma.emailVerificationCode.update({
    where: { id: verificationCode.id },
    data: { used: true }
  })
}
