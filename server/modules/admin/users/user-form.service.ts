import type {
  NormalizedAdminEditUserPayload,
  NormalizedAdminUserPayload
} from '#server/modules/admin/users/user-form.types'
import type {
  AdminUserFormResponse,
  AdminUserUpsertResponse
} from '#shared/types/admin/user-crud'

import { writeActivityLog } from '#server/modules/admin/activity-log/service'
import { prisma } from '#server/shared/prisma'

function formatDateForInput(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null
}

async function validateAdminUserPayload(
  payload: NormalizedAdminUserPayload,
  currentUserId?: string
) {
  const [userByPhone, userByEmail, existingUser] = await Promise.all([
    prisma.user.findUnique({
      where: {
        phone: payload.phone
      },
      select: {
        id: true
      }
    }),
    payload.email
      ? prisma.user.findUnique({
          where: {
            email: payload.email
          },
          select: {
            id: true
          }
        })
      : Promise.resolve(null),
    currentUserId
      ? prisma.user.findUnique({
          where: {
            id: currentUserId
          },
          select: {
            id: true
          }
        })
      : Promise.resolve(null)
  ])

  if (userByPhone && userByPhone.id !== currentUserId) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Пользователь с таким телефоном уже существует.'
    })
  }

  if (userByEmail && userByEmail.id !== currentUserId) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Пользователь с такой почтой уже существует.'
    })
  }

  if (currentUserId && !existingUser) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден.'
    })
  }
}

export async function getAdminUserFormData(userId?: string): Promise<AdminUserFormResponse> {
  if (!userId) {
    return {
      user: null
    }
  }

  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      id: true,
      role: true,
      name: true,
      surname: true,
      patronymic: true,
      emailVerified: true,
      source: true,
      email: true,
      phone: true,
      address: true,
      comment: true,
      clientType: true,
      saleAmount: true,
      birthday: true,
      passportSeries: true,
      passportNumber: true,
      passportIssuedBy: true,
      passportDepartmentCode: true,
      passportIssuedAt: true,
      birthPlace: true
    }
  })

  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден.'
    })
  }

  return {
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      surname: user.surname,
      patronymic: user.patronymic,
      emailVerified: user.emailVerified,
      source: user.source,
      email: user.email,
      phone: user.phone,
      address: user.address,
      comment: user.comment,
      clientType: user.clientType,
      saleAmount: user.saleAmount,
      birthday: formatDateForInput(user.birthday),
      passportSeries: user.passportSeries,
      passportNumber: user.passportNumber,
      passportIssuedBy: user.passportIssuedBy,
      passportDepartmentCode: user.passportDepartmentCode,
      passportIssuedAt: formatDateForInput(user.passportIssuedAt),
      birthPlace: user.birthPlace
    }
  }
}

const userIdentitySelect = {
  id: true,
  name: true,
  surname: true,
  patronymic: true,
  phone: true,
  email: true
} as const

function phoneLookupValues(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const national = digits.length === 11 ? digits.slice(1) : digits

  return [...new Set([
    phone,
    digits,
    national,
    `+7${national}`,
    `7${national}`,
    `8${national}`
  ].filter(Boolean))]
}

function toUserResponse(
  user: {
    id: string
    name: string
    surname: string | null
    patronymic: string | null
    phone: string
    email: string | null
  },
  linkedExisting: boolean
): AdminUserUpsertResponse {
  return {
    id: user.id,
    name: user.name,
    surname: user.surname,
    patronymic: user.patronymic,
    phone: user.phone,
    email: user.email,
    linkedExisting
  }
}

export async function createAdminUser(
  payload: NormalizedAdminUserPayload,
  actorId: string | null
): Promise<AdminUserUpsertResponse> {
  const [userByEmail, userByPhone] = await Promise.all([
    payload.email
      ? prisma.user.findFirst({
          where: {
            email: payload.email
          },
          select: userIdentitySelect
        })
      : Promise.resolve(null),
    prisma.user.findFirst({
      where: {
        phone: {
          in: phoneLookupValues(payload.phone)
        }
      },
      select: userIdentitySelect
    })
  ])

  if (userByEmail && userByPhone && userByEmail.id !== userByPhone.id) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Телефон и почта принадлежат разным пользователям.'
    })
  }

  const existingUser = userByPhone ?? userByEmail

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Пользователь с таким телефоном или почтой уже существует.',
      data: {
        user: toUserResponse(existingUser, true)
      }
    })
  }

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        temporary: true,
        role: payload.role,
        name: payload.name,
        surname: payload.surname,
        patronymic: payload.patronymic,
        source: 'Manual',
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        comment: payload.comment,
        clientType: payload.clientType,
        birthday: payload.birthday,
        passportSeries: payload.passportSeries,
        passportNumber: payload.passportNumber,
        passportIssuedBy: payload.passportIssuedBy,
        passportDepartmentCode: payload.passportDepartmentCode,
        passportIssuedAt: payload.passportIssuedAt,
        birthPlace: payload.birthPlace
      },
      select: userIdentitySelect
    })
    const userLabel = [created.surname, created.name, created.patronymic].filter(Boolean).join(' ') || created.phone

    await writeActivityLog(tx, {
      actorId,
      action: 'Create',
      entityType: 'User',
      entityId: created.id,
      entityLabel: userLabel,
      summary: `Создан пользователь «${userLabel}»`
    })

    return created
  })

  return toUserResponse(user, false)
}

export async function updateAdminUser(
  payload: NormalizedAdminEditUserPayload,
  actorId: string | null
): Promise<AdminUserUpsertResponse> {
  await validateAdminUserPayload(payload, payload.id)

  const existingUser = await prisma.user.findUnique({
    where: {
      id: payload.id
    },
    select: {
      emailVerified: true,
      saleAmount: true
    }
  })

  if (!existingUser) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден.'
    })
  }

  const userLabel = [payload.surname, payload.name, payload.patronymic].filter(Boolean).join(' ') || payload.phone
  const user = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: {
        id: payload.id
      },
      data: {
        role: payload.role,
        name: payload.name,
        surname: payload.surname,
        patronymic: payload.patronymic,
        emailVerified: payload.emailVerified ?? existingUser.emailVerified,
        source: payload.source,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        comment: payload.comment,
        clientType: payload.clientType,
        saleAmount: payload.saleAmount ?? existingUser.saleAmount,
        birthday: payload.birthday,
        passportSeries: payload.passportSeries,
        passportNumber: payload.passportNumber,
        passportIssuedBy: payload.passportIssuedBy,
        passportDepartmentCode: payload.passportDepartmentCode,
        passportIssuedAt: payload.passportIssuedAt,
        birthPlace: payload.birthPlace
      },
      select: {
        id: true
      }
    })

    await writeActivityLog(tx, {
      actorId,
      action: 'Update',
      entityType: 'User',
      entityId: updated.id,
      entityLabel: userLabel,
      summary: `Изменён пользователь «${userLabel}»`
    })

    return updated
  })

  return {
    id: user.id
  }
}
