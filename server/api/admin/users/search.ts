import type { UserSearchDto } from '#shared/types/admin/dto/user-search-dto'
import type { AdminUserSearchResponse } from '#shared/types/admin/response/user-search-response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'

const MAX_RESULTS = 20

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [name, surname, patronymic].filter(Boolean).join(' ')
}

function normalizeSearchText(value: string | null | undefined) {
  return value
    ?.trim()
    .toLocaleLowerCase('ru-RU')
    .replace(/\s+/g, ' ')
    ?? ''
}

function normalizePhoneSearch(value: string | null | undefined) {
  const digits = value?.replace(/\D/g, '') ?? ''

  if (digits.length === 11 && /^(7|8)/.test(digits)) {
    return digits.slice(1)
  }

  return digits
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
  const normalizedDigitsQuery = normalizePhoneSearch(query)
  const prefixedNormalizedVariants = normalizedDigitsQuery
    ? [`7${normalizedDigitsQuery}`, `8${normalizedDigitsQuery}`]
    : []
  const variants = [...new Set([
    query.trim(),
    digitsQuery,
    normalizedDigitsQuery,
    ...prefixedNormalizedVariants
  ].filter(Boolean))]

  return {
    OR: variants.map(value => ({
      phone: {
        contains: value
      }
    }))
  }
}

function matchesFullNameSearch(user: {
  name: string
  surname: string | null
  patronymic: string | null
}, query: string) {
  const terms = normalizeSearchText(query)
    .split(/\s+/)
    .filter(Boolean)

  if (!terms.length) {
    return true
  }

  const searchableParts = [
    normalizeSearchText(user.name),
    normalizeSearchText(user.surname),
    normalizeSearchText(user.patronymic),
    normalizeSearchText(buildFullName(user.name, user.surname, user.patronymic)),
    normalizeSearchText([user.surname, user.name, user.patronymic].filter(Boolean).join(' '))
  ].filter(Boolean)

  return terms.every(term => searchableParts.some(part => part.includes(term)))
}

export default defineEventHandler(async (event): Promise<AdminUserSearchResponse> => {
  const dto = normalizeSearchDto(await readBody<UserSearchDto>(event))
  const shouldUseInMemoryFullNameSearch = dto.type === 'full-name'
  const where = dto.type === 'phone'
    ? buildPhoneWhere(dto.query)
    : {}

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

  const filteredUsers = shouldUseInMemoryFullNameSearch
    ? users.filter(user => matchesFullNameSearch(user, dto.query))
    : users

  return {
    items: filteredUsers.map(user => ({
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
