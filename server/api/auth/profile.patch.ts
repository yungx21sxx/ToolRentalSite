import type { ProfileUpdateResponse } from '#shared/types/client/response/auth-user.response'

import { profileSchema } from '#server/schemas/profile.schemas'
import { prisma } from '#server/shared/prisma'
import { issueEmailChangeCode, toAuthUser } from '#server/utils/profile-email.utils'

export default defineEventHandler(async (event): Promise<ProfileUpdateResponse> => {
  const sessionUser = event.context.user

  if (!sessionUser) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const { email, name, surname, patronymic, phone } = profileSchema.parse(await readBody(event))
  const current = await prisma.user.findUnique({ where: { id: sessionUser.id } })

  if (!current) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Пользователь не авторизован'
    })
  }

  const phoneOwner = await prisma.user.findUnique({ where: { phone } })

  if (phoneOwner && phoneOwner.id !== current.id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Пользователь с таким телефоном уже существует.'
    })
  }

  const currentEmail = current.email?.trim().toLowerCase() ?? ''
  const emailChanged = email !== currentEmail
  const emailVerification = emailChanged
    ? await issueEmailChangeCode(current.id, email)
    : null

  const updated = await prisma.user.update({
    where: { id: current.id },
    data: {
      name,
      surname,
      patronymic,
      phone
    }
  })

  return {
    user: toAuthUser(updated),
    emailVerification
  }
})
