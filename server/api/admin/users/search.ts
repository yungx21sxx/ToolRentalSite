import type { UserSearchDto } from '#shared/types/admin/dto/user-search-dto'
import type { AdminUserSearchResponse } from '#shared/types/admin/response/user-search-response'
import type { Prisma } from '../../../../prisma/generated/client'

import Fuse from 'fuse.js'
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

function intersectIds(current: Set<string> | null, next: Set<string>) {
  if (!current) {
    return next
  }

  return new Set(Array.from(current).filter(id => next.has(id)))
}

function searchUsersByFullName<T extends {
  id: string
  name: string
  surname: string | null
  patronymic: string | null
}>(users: T[], query: string) {
  const documents = users.map(user => ({
    id: user.id,
    name: normalizeSearchText(user.name),
    surname: normalizeSearchText(user.surname),
    patronymic: normalizeSearchText(user.patronymic)
  }))
  const fuse = new Fuse(documents, {
    keys: ['name', 'surname', 'patronymic'],
    includeScore: true,
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2
  })
  const terms = normalizeSearchText(query)
    .split(/\s+/)
    .filter(term => term.length >= 2)
  const usersById = new Map(users.map(user => [user.id, user]))

  if (!terms.length) {
    const needle = normalizeSearchText(query)

    return users.filter((user) => {
      return [user.name, user.surname, user.patronymic]
        .some(part => normalizeSearchText(part).includes(needle))
    })
  }

  const scores = new Map<string, number>()
  let matchedIds: Set<string> | null = null

  for (const term of terms) {
    const hits = fuse.search(term)
    const hitIds = new Set<string>()

    for (const hit of hits) {
      hitIds.add(hit.item.id)
      scores.set(hit.item.id, (scores.get(hit.item.id) ?? 0) + (hit.score ?? 1))
    }

    matchedIds = intersectIds(matchedIds, hitIds)
  }

  return [...(matchedIds ?? [])]
    .sort((leftId, rightId) => (scores.get(leftId) ?? 1) - (scores.get(rightId) ?? 1))
    .flatMap((id) => {
      const user = usersById.get(id)

      return user ? [user] : []
    })
}

export default defineEventHandler(async (event): Promise<AdminUserSearchResponse> => {
  const dto = normalizeSearchDto(await readBody<UserSearchDto>(event))
  const shouldUseInMemoryFullNameSearch = dto.type === 'full-name'
  const where = dto.type === 'phone'
    ? buildPhoneWhere(dto.query)
    : {}

  const users = await prisma.user.findMany({
    where,
    ...(shouldUseInMemoryFullNameSearch ? {} : { take: MAX_RESULTS }),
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

  const filteredUsers = (shouldUseInMemoryFullNameSearch
    ? searchUsersByFullName(users, dto.query)
    : users).slice(0, MAX_RESULTS)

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
