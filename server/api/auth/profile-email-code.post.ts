import type { ProfileEmailVerification } from '#shared/types/client/response/auth-user.response'

import { issueEmailChangeCode, readEmailChangeToken } from '#server/utils/profile-email.utils'

export default defineEventHandler(async (event): Promise<ProfileEmailVerification> => {
  const sessionUser = event.context.user

  if (!sessionUser) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const body = await readBody(event)
  const token = typeof body?.token === 'string' ? body.token.trim() : ''

  if (!token) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось отправить код ещё раз. Вернитесь к форме и сохраните почту заново.'
    })
  }

  const payload = readEmailChangeToken(token, sessionUser.id)

  return issueEmailChangeCode(sessionUser.id, payload.email)
})
