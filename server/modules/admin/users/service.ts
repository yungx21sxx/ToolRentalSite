import type { NormalizedUserTableFetchDto } from '#server/modules/admin/users/types'
import type {
  ClientStatus,
  UserSource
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
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'
import { BookingStatus } from '#shared/enums/bookings'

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

function buildFullNameSearchCondition(query: string): Prisma.UserWhereInput {
  const terms = query
    .split(/\s+/)
    .map(term => term.trim())
    .filter(Boolean)

  return {
    AND: terms.map(term => ({
      OR: [
        {
          name: {
            contains: term
          }
        },
        {
          surname: {
            contains: term
          }
        },
        {
          patronymic: {
            contains: term
          }
        }
      ]
    }))
  }
}

function buildPhoneSearchCondition(query: string): Prisma.UserWhereInput {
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

function buildUsersWhere(dto: NormalizedUserTableFetchDto): Prisma.UserWhereInput {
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

  if (dto.search?.query) {
    filters.push(
      dto.search.type === 'phone'
        ? buildPhoneSearchCondition(dto.search.query)
        : buildFullNameSearchCondition(dto.search.query)
    )
  }

  if (!filters.length) {
    return {}
  }

  return {
    AND: filters
  }
}

function resolveCurrentBookingStatus(
  statuses: Array<AdminUserCurrentBookingStatus>
): AdminUserCurrentBookingStatus {
  if (statuses.includes(BookingStatus.Overdue)) {
    return BookingStatus.Overdue
  }

  if (statuses.includes(BookingStatus.Active)) {
    return BookingStatus.Active
  }

  if (statuses.includes(BookingStatus.Pending)) {
    return BookingStatus.Pending
  }

  return null
}

function mapClientStatus(debtAmount: number): ClientStatus {
  return debtAmount > 0 ? 'debtor' : 'debt-free'
}

function mapTableRow(user: {
  id: string
  createdAt: Date
  name: string
  surname: string | null
  patronymic: string | null
  phone: string
  role: 'Admin' | 'User'
  source: 'Submit' | 'Manual'
  bookings: Array<{
    status: 'Pending' | 'Active' | 'Cancelled' | 'Completed' | 'Overdue'
    totalCost: number
  }>
}): AdminUserTableRowResponse {
  const debtAmount = user.bookings
    .filter(booking => booking.status === BookingStatus.Overdue)
    .reduce((total, booking) => total + booking.totalCost, 0)

  return {
    id: user.id,
    createdAt: user.createdAt.toISOString(),
    fullName: buildFullName(user.name, user.surname, user.patronymic),
    debtAmount,
    phone: user.phone,
    currentBookingStatus: resolveCurrentBookingStatus(
      user.bookings.map(booking => booking.status)
    ),
    source: mapSourceFromDatabase(user.source),
    role: user.role,
    clientStatus: mapClientStatus(debtAmount)
  }
}

export async function getAdminUsersTable(
  dto: NormalizedUserTableFetchDto
): Promise<AdminUserTableResponse> {
  const where = buildUsersWhere(dto)
  const skip = (dto.page - 1) * dto.pageSize

  const [total, users] = await prisma.$transaction([
    prisma.user.count({
      where
    }),
    prisma.user.findMany({
      where,
      orderBy: [
        {
          createdAt: 'desc'
        },
        {
          name: 'asc'
        }
      ],
      skip,
      take: dto.pageSize,
      select: {
        id: true,
        createdAt: true,
        name: true,
        surname: true,
        patronymic: true,
        phone: true,
        role: true,
        source: true,
        bookings: {
          select: {
            status: true,
            totalCost: true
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
      }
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
