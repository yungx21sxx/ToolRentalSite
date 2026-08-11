import type { H3Event } from 'h3'
import type { LoginDTO } from '#shared/types/client/dto/auth.dto'

import { prisma } from '#server/shared/prisma'
import { generateVerificationCode, sendEmailVerificationCode } from '#server/utils/mail.utils'

interface AuthEmailResponse {
  email: string | null
}

export default defineEventHandler(async (event: H3Event): Promise<AuthEmailResponse> => {
  const body = await readBody<Partial<LoginDTO>>(event)
  const email = body.email?.trim()

  if (!email) {
    throw createError({ statusCode: 400, message: 'Email обязателен.' })
  }

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    throw createError({ statusCode: 404, message: 'Пользователь не найден' })
  }

  const code = await generateVerificationCode(user.id)

  try {
    await sendEmailVerificationCode(email, code)
  } catch {
    await prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } })
    throw createError({
      statusCode: 500,
      statusMessage: 'Не удалось отправить код подтверждения. Попробуйте позже.'
    })
  }

  return { email: user.email }
})
