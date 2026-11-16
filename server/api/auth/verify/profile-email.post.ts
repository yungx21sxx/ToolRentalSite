import type { AuthUserResponse } from '#shared/types/client/response/auth-user.response'

import { prisma } from '#server/shared/prisma'
import { consumeVerificationCode, readEmailChangeToken, toAuthUser } from '#server/utils/profile-email.utils'

export default defineEventHandler(async (event): Promise<AuthUserResponse> => {
  const sessionUser = event.context.user

  if (!sessionUser) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const body = await readBody(event)
  const token = typeof body?.token === 'string' ? body.token.trim() : ''
  const code = typeof body?.code === 'string' ? body.code.trim() : ''

  if (!token || !code) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Код подтверждения обязателен.'
    })
  }

  const payload = readEmailChangeToken(token, sessionUser.id)
  const owner = await prisma.user.findUnique({ where: { email: payload.email } })

  if (owner && owner.id !== sessionUser.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Пользователь с таким email уже существует.'
    })
  }

  await consumeVerificationCode(payload.codeId, sessionUser.id, code)

  const updated = await prisma.user.update({
    where: { id: sessionUser.id },
    data: {
      email: payload.email,
      emailVerified: true
    }
  })

  return toAuthUser(updated)
})
