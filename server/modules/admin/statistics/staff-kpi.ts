import type {
  AdminStaffKpiItem,
  AdminStaffKpiResponse
} from '#shared/types/admin/response/staff-kpi.response'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

import { prisma } from '#server/shared/prisma'
import { BookingStatus } from '#shared/enums/bookings'
import { SaleOrderStatus } from '#shared/enums/sale-orders'

interface AdminStaffKpiFilters {
  startDate?: string | null
  endDate?: string | null
  userId?: string | null
}

const revenueStatuses = new Set<BookingStatus>([
  BookingStatus.InProgress,
  BookingStatus.Closed,
  BookingStatus.Overdue
])

const activeStatuses = new Set<BookingStatus>([
  BookingStatus.SiteRequest,
  BookingStatus.InProgress,
  BookingStatus.Booked,
  BookingStatus.Overdue
])

function isValidDate(date: Date) {
  return !Number.isNaN(date.getTime())
}

function parseDate(value?: string | null) {
  if (!value) {
    return null
  }

  const parsed = new Date(value)

  return isValidDate(parsed) ? parsed : null
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ').trim() || name
}

function saleOrderRevenue(order: { saleAmount: number, saleTotalCost: number, totalCost: number }) {
  return order.saleAmount > 0 ? order.saleTotalCost : order.totalCost
}

function rate(part: number, total: number) {
  if (!total) {
    return null
  }

  return Math.round((part / total) * 100)
}

function createEmptyItem(
  user: { id: string, name: string, surname: string | null, patronymic: string | null, role: UserRoles }
): AdminStaffKpiItem {
  return {
    id: user.id,
    label: buildFullName(user.name, user.surname, user.patronymic),
    role: user.role,
    bookings: 0,
    revenue: 0,
    averageCheck: 0,
    activeBookings: 0,
    overdueBookings: 0,
    completedBookings: 0,
    cancelledBookings: 0,
    pendingBookings: 0,
    heldDeposits: 0,
    closedRate: null,
    conversionRate: null,
    averageCloseDays: null,
    sales: 0,
    salesRevenue: 0,
    averageSaleCheck: 0
  }
}

export async function getAdminStaffKpi(
  filters: AdminStaffKpiFilters = {}
): Promise<AdminStaffKpiResponse> {
  const startDate = parseDate(filters.startDate)
  const endDate = parseDate(filters.endDate)
  const endDateExclusive = endDate ? addDays(endDate, 1) : null
  const createdAtFilter = {
    ...(startDate || endDateExclusive
      ? {
          createdAt: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDateExclusive ? { lt: endDateExclusive } : {})
          }
        }
      : {})
  }
  const userWhere = {
    role: {
      in: ['Admin', 'Employee'] as const
    },
    ...(filters.userId
      ? {
          id: filters.userId
        }
      : {})
  }

  const [staff, bookings, saleOrders, deposits] = await Promise.all([
    prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        role: true
      },
      orderBy: [
        { surname: 'asc' },
        { name: 'asc' }
      ]
    }),
    prisma.booking.findMany({
      where: {
        ...createdAtFilter,
        administratedById: filters.userId
          ? filters.userId
          : {
              not: null
            }
      },
      select: {
        administratedById: true,
        status: true,
        totalCost: true,
        startDate: true,
        closeDate: true
      }
    }),
    prisma.saleOrder.findMany({
      where: {
        ...createdAtFilter,
        administratedById: filters.userId
          ? filters.userId
          : {
              not: null
            }
      },
      select: {
        administratedById: true,
        status: true,
        totalCost: true,
        saleAmount: true,
        saleTotalCost: true
      }
    }),
    prisma.deposit.findMany({
      where: {
        returnedAt: null,
        createdById: filters.userId
          ? filters.userId
          : {
              not: null
            },
        ...(startDate || endDateExclusive
          ? {
              acceptedAt: {
                ...(startDate ? { gte: startDate } : {}),
                ...(endDateExclusive ? { lt: endDateExclusive } : {})
              }
            }
          : {})
      },
      select: {
        createdById: true,
        acceptedAmount: true
      }
    })
  ])

  const itemsMap = new Map<string, AdminStaffKpiItem>(
    staff.map(user => [user.id, createEmptyItem(user as { id: string, name: string, surname: string | null, patronymic: string | null, role: UserRoles })])
  )
  const closeDaysMap = new Map<string, number[]>()
  const revenueBookingsCount = new Map<string, number>()

  bookings.forEach((booking) => {
    if (!booking.administratedById) {
      return
    }

    const current = itemsMap.get(booking.administratedById)

    if (!current) {
      return
    }

    const status = booking.status as BookingStatus

    current.bookings += 1

    if (revenueStatuses.has(status)) {
      current.revenue += booking.totalCost
      revenueBookingsCount.set(
        booking.administratedById,
        (revenueBookingsCount.get(booking.administratedById) ?? 0) + 1
      )
    }

    if (activeStatuses.has(status)) {
      current.activeBookings += 1
    }

    if (status === BookingStatus.Overdue) {
      current.overdueBookings += 1
    }

    if (status === BookingStatus.Closed) {
      current.completedBookings += 1
    }

    if (status === BookingStatus.Cancelled) {
      current.cancelledBookings += 1
    }

    if (status === BookingStatus.SiteRequest) {
      current.pendingBookings += 1
    }

    if (booking.closeDate) {
      const days = Math.max(
        0,
        Math.ceil((booking.closeDate.getTime() - booking.startDate.getTime()) / (1000 * 60 * 60 * 24))
      )
      const list = closeDaysMap.get(booking.administratedById) ?? []
      list.push(days)
      closeDaysMap.set(booking.administratedById, list)
    }
  })

  deposits.forEach((deposit) => {
    if (!deposit.createdById) {
      return
    }

    const current = itemsMap.get(deposit.createdById)

    if (!current) {
      return
    }

    current.heldDeposits += deposit.acceptedAmount
  })

  saleOrders.forEach((order) => {
    if (!order.administratedById) {
      return
    }

    const current = itemsMap.get(order.administratedById)

    if (!current) {
      return
    }

    if (order.status !== SaleOrderStatus.Sold) {
      return
    }

    current.sales += 1
    current.salesRevenue += saleOrderRevenue(order)
  })

  const items = Array.from(itemsMap.values()).map((item) => {
    const revenueCount = revenueBookingsCount.get(item.id) ?? 0
    const closeDays = closeDaysMap.get(item.id) ?? []

    return {
      ...item,
      averageCheck: revenueCount ? Math.round(item.revenue / revenueCount) : 0,
      closedRate: rate(item.completedBookings, item.bookings),
      conversionRate: rate(item.completedBookings, item.bookings),
      averageCloseDays: closeDays.length
        ? Math.round(closeDays.reduce((total, days) => total + days, 0) / closeDays.length)
        : null,
      averageSaleCheck: item.sales ? Math.round(item.salesRevenue / item.sales) : 0
    }
  }).sort((left, right) => {
    return right.revenue - left.revenue
      || right.salesRevenue - left.salesRevenue
      || left.label.localeCompare(right.label, 'ru')
  })

  return {
    items,
    generatedAt: new Date().toISOString()
  }
}
