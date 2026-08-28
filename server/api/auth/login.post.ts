import type { LoginDTO } from '#shared/types/client/dto/auth.dto'

import { prisma } from '#server/shared/prisma'
import { generateVerificationCode, sendEmailVerificationCode } from '#server/utils/mail.utils'

interface AuthEmailResponse {
  email: string | null
}

export default defineEventHandler(async (event): Promise<AuthEmailResponse> => {
  const body = await readBody<Partial<LoginDTO>>(event)
  const email = body.email?.trim()

  if (!email) {
    throw createError({ statusCode: 400, statusMessage: 'Email обязателен.' })
  }

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    throw createError({ statusCode: 404, statusMessage: 'Пользователь не найден' })
  }

  const code = await generateVerificationCode(user.id)

  try {
    await sendEmailVerificationCode(email, code)
  } catch (error: unknown) {
    await prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } })
    console.error(error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Не удалось отправить код подтверждения. Попробуйте позже.'
    })
  }

  return { email: user.email }
})
