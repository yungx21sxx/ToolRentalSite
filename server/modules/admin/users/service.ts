import type { NormalizedUserTableFetchDto } from '#server/modules/admin/users/types'
import type {
  ClientStatus,
  UserSource,
  UsersTableSortField,
  UsersTableSortingItemDto
} from '#shared/types/admin/dto/user-table-fetch.dto'
import type {
  AdminUserInfoResponse,
  AdminUserInfoValue
} from '#shared/types/admin/response/user-info.response'
import type {
  AdminUserCurrentBookingStatus,
  AdminUserTableResponse,
  AdminUserTableRowResponse
} from '#shared/types/admin/response/user-table.response'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'
import { BookingStatus } from '#shared/enums/bookings'
import { SaleOrderStatus } from '#shared/enums/sale-orders'

const revenueStatuses = new Set<BookingStatus>([
  BookingStatus.InProgress,
  BookingStatus.Closed,
  BookingStatus.Overdue
])

function mapSourceFromDatabase(value: 'Submit' | 'Manual'): UserSource {
  return value === 'Manual' ? 'manual' : 'submit'
}

function mapSourceToDatabase(value: UserSource) {
  return value === 'manual' ? 'Manual' : 'Submit'
}

function mapRoleToDatabase(value: NonNullable<NormalizedUserTableFetchDto['filters']['role']>) {
  return value === 'Admin' ? 'Admin' : 'User'
}

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function formatDateForInput(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null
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

  if (digits.length === 11 && /^[78]/.test(digits)) {
    return digits.slice(1)
  }

  return digits
}

function matchesFullNameSearch(
  user: Pick<Prisma.UserGetPayload<object>, 'name' | 'surname' | 'patronymic'>,
  query: string
) {
  const terms = normalizeSearchText(query)
    .split(' ')
    .filter(Boolean)

  if (!terms.length) {
    return true
  }

  const searchableParts = [
    normalizeSearchText(user.name),
    normalizeSearchText(user.surname),
    normalizeSearchText(user.patronymic),
    normalizeSearchText(buildFullName(user.name, user.surname, user.patronymic))
  ].filter(Boolean)

  return terms.every((term) => {
    return searchableParts.some(part => part.includes(term))
  })
}

function buildPhoneSearchCondition(query: string): Prisma.UserWhereInput {
  const trimmedQuery = query.trim()
  const digitsQuery = query.replace(/\D/g, '')
  const normalizedDigitsQuery = normalizePhoneSearch(query)
  const prefixedNormalizedVariants = normalizedDigitsQuery
    ? [`7${normalizedDigitsQuery}`, `8${normalizedDigitsQuery}`]
    : []

  const variants = [...new Set([
    trimmedQuery,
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

function buildUsersWhere(dto: NormalizedUserTableFetchDto, includeSearch = true): Prisma.UserWhereInput {
  const filters: Prisma.UserWhereInput[] = []

  if (dto.filters.role) {
    filters.push({
      role: mapRoleToDatabase(dto.filters.role)
    })
  }

  if (dto.filters.source) {
    filters.push({
      source: mapSourceToDatabase(dto.filters.source)
    })
  }

  if (dto.filters.status === 'debtor') {
    filters.push({
      bookings: {
        some: {
          status: BookingStatus.Overdue
        }
      }
    })
  }

  if (dto.filters.status === 'debt-free') {
    filters.push({
      bookings: {
        none: {
          status: BookingStatus.Overdue
        }
      }
    })
  }

  if (includeSearch && dto.search?.query) {
    filters.push(
      dto.search.type === 'phone'
        ? buildPhoneSearchCondition(dto.search.query)
        : {
            OR: [
              {
                name: {
                  contains: dto.search.query
                }
              },
              {
                surname: {
                  contains: dto.search.query
                }
              },
              {
                patronymic: {
                  contains: dto.search.query
                }
              }
            ]
          }
    )
  }

  if (!filters.length) {
    return {}
  }

  return {
    AND: filters
  }
}

function matchesSearch(
  user: Pick<Prisma.UserGetPayload<object>, 'name' | 'surname' | 'patronymic' | 'phone'>,
  search: NormalizedUserTableFetchDto['search']
) {
  if (!search?.query) {
    return true
  }

  return matchesFullNameSearch(user, search.query)
}

function resolveCurrentBookingStatus(
  statuses: Array<AdminUserCurrentBookingStatus>
): AdminUserCurrentBookingStatus {
  if (statuses.includes(BookingStatus.Overdue)) {
    return BookingStatus.Overdue
  }

  if (statuses.includes(BookingStatus.InProgress)) {
    return BookingStatus.InProgress
  }

  if (statuses.includes(BookingStatus.Booked)) {
    return BookingStatus.Booked
  }

  if (statuses.includes(BookingStatus.SiteRequest)) {
    return BookingStatus.SiteRequest
  }

  return null
}

function mapClientStatus(debtAmount: number): ClientStatus {
  return debtAmount > 0 ? 'debtor' : 'debt-free'
}

function getSaleOrderAmount(order: {
  status: string
  saleAmount: number
  saleTotalCost: number
  totalCost: number
}) {
  if (order.status !== SaleOrderStatus.Sold) {
    return 0
  }

  return order.saleAmount > 0 ? order.saleTotalCost : order.totalCost
}

function getBookingRevenue(booking: {
  status: string
  saleTotalCost: number
}) {
  if (!revenueStatuses.has(booking.status as BookingStatus)) {
    return 0
  }

  return booking.saleTotalCost
}

function mapTableRow(user: {
  id: string
  createdAt: Date
  name: string
  surname: string | null
  patronymic: string | null
  phone: string
  role: UserRoles
  source: 'Submit' | 'Manual'
  bookings: Array<{
    status: 'SiteRequest' | 'InProgress' | 'Booked' | 'Cancelled' | 'Closed' | 'Overdue'
    totalCost: number
    saleTotalCost: number
  }>
  saleOrders: Array<{
    status: string
    saleAmount: number
    saleTotalCost: number
    totalCost: number
  }>
}): AdminUserTableRowResponse {
  const debtAmount = user.bookings
    .filter(booking => booking.status === BookingStatus.Overdue)
    .reduce((total, booking) => total + booking.totalCost, 0)
  const revenue = user.bookings.reduce((total, booking) => total + getBookingRevenue(booking), 0)
  const purchasesAmount = user.saleOrders.reduce((total, order) => total + getSaleOrderAmount(order), 0)

  return {
    id: user.id,
    createdAt: user.createdAt.toISOString(),
    fullName: buildFullName(user.name, user.surname, user.patronymic),
    debtAmount,
    bookingsCount: user.bookings.length,
    revenue,
    purchasesAmount,
    phone: user.phone,
    currentBookingStatus: resolveCurrentBookingStatus(
      user.bookings.map(booking => booking.status)
    ),
    source: mapSourceFromDatabase(user.source),
    role: user.role,
    clientStatus: mapClientStatus(debtAmount)
  }
}

function compareSortField(
  left: AdminUserTableRowResponse,
  right: AdminUserTableRowResponse,
  field: UsersTableSortField
) {
  switch (field) {
    case 'createdAt':
      return left.createdAt.localeCompare(right.createdAt)
    case 'debtAmount':
      return left.debtAmount - right.debtAmount
    case 'bookingsCount':
      return left.bookingsCount - right.bookingsCount
    case 'revenue':
      return left.revenue - right.revenue
    case 'purchasesAmount':
      return left.purchasesAmount - right.purchasesAmount
  }
}

function compareTableRows(
  left: AdminUserTableRowResponse,
  right: AdminUserTableRowResponse,
  sorting: UsersTableSortingItemDto[]
) {
  for (const item of sorting) {
    const result = compareSortField(left, right, item.field)

    if (result !== 0) {
      return item.direction === 'desc' ? -result : result
    }
  }

  return left.fullName.localeCompare(right.fullName, 'ru')
    || left.id.localeCompare(right.id)
}

function shouldSortInMemory(dto: NormalizedUserTableFetchDto) {
  const usesFullNameSearch = dto.search?.type === 'full-name' && Boolean(dto.search.query)
  const sortsByComputedField = dto.sorting.some(item => item.field !== 'createdAt')

  return usesFullNameSearch || sortsByComputedField
}

export async function getAdminUsersTable(
  dto: NormalizedUserTableFetchDto
): Promise<AdminUserTableResponse> {
  const skip = (dto.page - 1) * dto.pageSize
  const shouldUseInMemoryFullNameSearch = dto.search?.type === 'full-name' && Boolean(dto.search.query)
  const baseWhere = buildUsersWhere(dto, !shouldUseInMemoryFullNameSearch)
  const userSelect = {
    id: true,
    createdAt: true,
    name: true,
    surname: true,
    patronymic: true,
    phone: true,
    role: true,
    source: true,
    saleOrders: {
      select: {
        status: true,
        totalCost: true,
        saleAmount: true,
        saleTotalCost: true
      }
    },
    bookings: {
      select: {
        status: true,
        totalCost: true,
        saleTotalCost: true
      },
      orderBy: [
        {
          endDate: 'desc'
        },
        {
          createdAt: 'desc'
        }
      ]
    }
  } satisfies Prisma.UserSelect

  if (shouldSortInMemory(dto)) {
    const users = await prisma.user.findMany({
      where: baseWhere,
      select: userSelect
    })

    const filteredUsers = shouldUseInMemoryFullNameSearch
      ? users.filter(user => matchesSearch(user, dto.search))
      : users
    const sortedUsers = filteredUsers
      .map(mapTableRow)
      .sort((left, right) => compareTableRows(left, right, dto.sorting))
    const paginatedUsers = sortedUsers.slice(skip, skip + dto.pageSize)

    return {
      items: paginatedUsers,
      meta: {
        page: dto.page,
        pageSize: dto.pageSize,
        total: filteredUsers.length,
        pageCount: Math.max(1, Math.ceil(filteredUsers.length / dto.pageSize))
      }
    }
  }

  const createdAtDirection = dto.sorting.find(item => item.field === 'createdAt')?.direction ?? 'desc'

  const [total, users] = await prisma.$transaction([
    prisma.user.count({
      where: baseWhere
    }),
    prisma.user.findMany({
      where: baseWhere,
      orderBy: [
        {
          createdAt: createdAtDirection
        },
        {
          name: 'asc'
        }
      ],
      skip,
      take: dto.pageSize,
      select: userSelect
    })
  ])

  return {
    items: users.map(mapTableRow),
    meta: {
      page: dto.page,
      pageSize: dto.pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / dto.pageSize))
    }
  }
}

export async function getAdminUserInfo(userId: string): Promise<AdminUserInfoResponse> {
  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      id: true,
      createdAt: true,
      temporary: true,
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
      birthPlace: true,
      bookings: {
        orderBy: [
          {
            startDate: 'desc'
          },
          {
            createdAt: 'desc'
          }
        ],
        select: {
          id: true,
          createdAt: true,
          startDate: true,
          endDate: true,
          closeDate: true,
          status: true,
          totalCost: true,
          deposit: true,
          comment: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          pickupPointId: true,
          pickupPoint: {
            select: {
              address: true
            }
          },
          items: {
            orderBy: {
              product: {
                name: 'asc'
              }
            },
            select: {
              quantity: true,
              productId: true,
              product: {
                select: {
                  name: true
                }
              }
            }
          }
        }
      }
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
      createdAt: user.createdAt.toISOString(),
      fullName: buildFullName(user.name, user.surname, user.patronymic),
      role: user.role,
      temporary: user.temporary,
      emailVerified: user.emailVerified,
      source: user.source,
      name: user.name,
      surname: user.surname,
      patronymic: user.patronymic,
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
      birthPlace: user.birthPlace,
      bookings: user.bookings.map(booking => ({
        id: booking.id,
        createdAt: booking.createdAt.toISOString(),
        startDate: booking.startDate.toISOString(),
        endDate: booking.endDate.toISOString(),
        closeDate: booking.closeDate?.toISOString() ?? null,
        status: booking.status as BookingStatus,
        totalCost: booking.totalCost,
        deposit: booking.deposit,
        pickupPointId: booking.pickupPointId,
        pickupPointLabel: booking.pickupPoint.address,
        comment: booking.comment,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerEmail: booking.customerEmail,
        items: booking.items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity
        }))
      }))
    } satisfies AdminUserInfoValue
  }
}
