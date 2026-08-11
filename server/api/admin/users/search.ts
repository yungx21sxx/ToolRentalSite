import type { UserSearchDto } from '#shared/types/admin/dto/user-search-dto'
import type { AdminUserSearchResponse } from '#shared/types/admin/response/user-search-response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'

const MAX_RESULTS = 20

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [name, surname, patronymic].filter(Boolean).join(' ')
}

function normalizeSearchDto(dto: UserSearchDto) {
  const type = dto?.type
  const query = dto?.query?.trim()

  if (type !== 'full-name' && type !== 'phone') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Указан некорректный тип поиска.'
    })
  }

  if (!query) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Поисковый запрос не должен быть пустым.'
    })
  }

  return {
    type,
    query
  }
}

function buildPhoneWhere(query: string): Prisma.UserWhereInput {
  const digitsQuery = query.replace(/\D/g, '')
  const variants = [...new Set([query, digitsQuery].filter(Boolean))]

  return {
    OR: variants.map(value => ({
      phone: {
        contains: value
      }
    }))
  }
}

function buildFullNameWhere(query: string): Prisma.UserWhereInput {
  const [surname, name, patronymic] = query
    .split(/\s+/)
    .map(part => part.trim())
    .filter(Boolean)
    .slice(0, 3)

  const filters: Prisma.UserWhereInput[] = []

  if (name) {
    filters.push({
      name: {
        contains: name
      }
    })
  }

  if (surname) {
    filters.push({
      surname: {
        contains: surname
      }
    })
  }

  if (patronymic) {
    filters.push({
      patronymic: {
        contains: patronymic
      }
    })
  }

  if (!filters.length) {
    return {}
  }

  return {
    AND: filters
  }
}

export default defineEventHandler(async (event): Promise<AdminUserSearchResponse> => {
  const dto = normalizeSearchDto(await readBody<UserSearchDto>(event))
  const where = dto.type === 'phone'
    ? buildPhoneWhere(dto.query)
    : buildFullNameWhere(dto.query)

  const users = await prisma.user.findMany({
    where,
    take: MAX_RESULTS,
    orderBy: [
      {
        surname: 'asc'
      },
      {
        name: 'asc'
      },
      {
        createdAt: 'desc'
      }
    ],
    select: {
      id: true,
      name: true,
      surname: true,
      patronymic: true,
      phone: true,
      email: true
    }
  })

  return {
    items: users.map(user => ({
      uuid: user.id,
      name: user.name,
      surname: user.surname,
      patronymic: user.patronymic,
      fullName: buildFullName(user.name, user.surname, user.patronymic),
      phone: user.phone,
      email: user.email
    }))
  }
})
