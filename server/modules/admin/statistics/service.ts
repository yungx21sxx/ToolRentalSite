import type {
  AdminStatisticsCategoryRevenueItem,
  AdminStatisticsPickupPointItem,
  AdminStatisticsResponse,
  AdminStatisticsRevenuePoint,
  AdminStatisticsStatusItem,
  AdminStatisticsUserProfitItem
} from '#shared/types/admin/response/statistics.response'

import { prisma } from '#server/shared/prisma'
import { BookingStatus } from '#shared/enums/bookings'
import { SaleOrderStatus } from '#shared/enums/sale-orders'
import { bookingStatusLabel } from '#shared/orders/status'

interface AdminStatisticsFilters {
  startDate?: string | null
  endDate?: string | null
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

const bookingStatusLabels = bookingStatusLabel

function sortByRevenue<T extends { revenue: number, bookings: number, label: string }>(left: T, right: T) {
  return right.revenue - left.revenue
    || right.bookings - left.bookings
    || left.label.localeCompare(right.label, 'ru')
}

function countUniqueBooking(groups: Map<string, Set<string>>, key: string, bookingId: string, onCount: () => void) {
  const counted = groups.get(key) ?? new Set<string>()

  if (counted.has(bookingId)) {
    return
  }

  counted.add(bookingId)
  groups.set(key, counted)
  onCount()
}

function sumBy<T>(items: T[], getValue: (item: T) => number) {
  return items.reduce((total, item) => total + getValue(item), 0)
}

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function createMonthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1)
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function saleOrderRevenue(order: { saleAmount: number, saleTotalCost: number, totalCost: number }) {
  return order.saleAmount > 0 ? order.saleTotalCost : order.totalCost
}

function getRentalDays(startDate: Date, endDate: Date) {
  const diffInMs = endDate.getTime() - startDate.getTime()
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  return Math.max(1, diffInDays)
}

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

function createRevenueRange(length = 12) {
  const currentMonthStart = createMonthStart(new Date())
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    year: '2-digit'
  })

  return Array.from({ length }, (_, index) => {
    const start = addMonths(currentMonthStart, index - (length - 1))
    const end = addMonths(start, 1)

    return {
      key: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`,
      label: formatter.format(start).replace('.', ''),
      start,
      end
    }
  })
}

function createDailyRevenueRange(startDate: Date, endDateExclusive: Date) {
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short'
  })
  const items: Array<{ key: string, label: string, start: Date, end: Date }> = []
  let cursor = new Date(startDate)

  while (cursor < endDateExclusive) {
    const next = addDays(cursor, 1)

    items.push({
      key: cursor.toISOString(),
      label: formatter.format(cursor).replace('.', ''),
      start: new Date(cursor),
      end: next
    })

    cursor = next
  }

  return items
}

function createRevenueRangeForFilters(
  bookings: Array<{ createdAt: Date }>,
  filters: { startDate: Date | null, endDateExclusive: Date | null }
) {
  const now = new Date()

  if (!filters.startDate && !filters.endDateExclusive) {
    return createRevenueRange()
  }

  const oldestBookingDate = bookings
    .map(booking => booking.createdAt)
    .sort((left, right) => left.getTime() - right.getTime())[0] ?? now

  const startDate = filters.startDate ?? oldestBookingDate
  const endDateExclusive = filters.endDateExclusive ?? addDays(now, 1)
  return createDailyRevenueRange(startDate, endDateExclusive)
}

export async function getAdminStatistics(
  filters: AdminStatisticsFilters = {}
): Promise<AdminStatisticsResponse> {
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
  const [bookings, saleOrders, expensesAggregation] = await Promise.all([
    prisma.booking.findMany({
      where: createdAtFilter,
      select: {
        id: true,
        createdAt: true,
        startDate: true,
        endDate: true,
        status: true,
        totalCost: true,
        deposit: true,
        administratedById: true,
        administratedBy: {
          select: {
            id: true,
            name: true,
            surname: true,
            patronymic: true
          }
        },
        pickupPointId: true,
        pickupPoint: {
          select: {
            label: true
          }
        },
        items: {
          select: {
            quantity: true,
            product: {
              select: {
                dailyPrice: true,
                subCategory: {
                  select: {
                    id: true,
                    name: true,
                    category: {
                      select: {
                        id: true,
                        name: true,
                        slug: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }),
    prisma.saleOrder.findMany({
      where: createdAtFilter,
      select: {
        id: true,
        createdAt: true,
        status: true,
        totalCost: true,
        saleAmount: true,
        saleTotalCost: true
      }
    }),
    prisma.expense.aggregate({
      _sum: {
        amount: true
      },
      where: {
        ...(startDate
          ? {
              expenseDate: {
                gte: startDate
              }
            }
          : {}),
        ...(endDateExclusive
          ? {
              expenseDate: {
                ...(startDate ? { gte: startDate } : {}),
                lt: endDateExclusive
              }
            }
          : {})
      }
    })
  ])

  const revenueBookings = bookings.filter(booking => revenueStatuses.has(booking.status as BookingStatus))
  const soldOrders = saleOrders.filter(order => order.status === SaleOrderStatus.Sold)
  const totalSalesRevenue = sumBy(soldOrders, saleOrderRevenue)
  const totalRevenue = sumBy(revenueBookings, booking => booking.totalCost)
  const totalExpenses = expensesAggregation._sum.amount ?? 0
  const totalDeposits = sumBy(revenueBookings, booking => booking.deposit)
  const averageCheck = revenueBookings.length
    ? Math.round(totalRevenue / revenueBookings.length)
    : 0

  const revenueRange = createRevenueRangeForFilters([...bookings, ...saleOrders], {
    startDate,
    endDateExclusive
  })
  const currentMonthStart = revenueRange[revenueRange.length - 1]?.start ?? createMonthStart(new Date())
  const previousMonthStart = addMonths(currentMonthStart, -1)

  const currentMonthRevenue = sumBy(
    revenueBookings.filter(booking => booking.createdAt >= currentMonthStart),
    booking => booking.totalCost
  ) + sumBy(
    soldOrders.filter(order => order.createdAt >= currentMonthStart),
    saleOrderRevenue
  )

  const previousMonthRevenue = sumBy(
    revenueBookings.filter(booking => (
      booking.createdAt >= previousMonthStart
      && booking.createdAt < currentMonthStart
    )),
    booking => booking.totalCost
  ) + sumBy(
    soldOrders.filter(order => (
      order.createdAt >= previousMonthStart
      && order.createdAt < currentMonthStart
    )),
    saleOrderRevenue
  )

  const revenueGrowth = previousMonthRevenue > 0
    ? Math.round(((currentMonthRevenue - previousMonthRevenue) / previousMonthRevenue) * 100)
    : currentMonthRevenue > 0
      ? 100
      : null

  const revenueDynamics = revenueRange.map<AdminStatisticsRevenuePoint>((month) => {
    const monthBookings = revenueBookings.filter(booking => (
      booking.createdAt >= month.start
      && booking.createdAt < month.end
    ))

    const monthSales = soldOrders.filter(order => (
      order.createdAt >= month.start
      && order.createdAt < month.end
    ))

    return {
      key: month.key,
      label: month.label,
      revenue: sumBy(monthBookings, booking => booking.totalCost),
      bookings: monthBookings.length,
      salesRevenue: sumBy(monthSales, saleOrderRevenue),
      sales: monthSales.length
    }
  })

  const bookingsByStatus = Object.values(BookingStatus).map<AdminStatisticsStatusItem>(status => ({
    status,
    label: bookingStatusLabels[status],
    count: bookings.filter(booking => booking.status === status).length
  }))

  const pickupPointMap = new Map<string, AdminStatisticsPickupPointItem>()

  bookings.forEach((booking) => {
    const current = pickupPointMap.get(booking.pickupPointId) ?? {
      id: booking.pickupPointId,
      label: booking.pickupPoint.label,
      bookings: 0,
      activeBookings: 0,
      revenue: 0
    }

    current.bookings += 1

    if (activeStatuses.has(booking.status as BookingStatus)) {
      current.activeBookings += 1
    }

    if (revenueStatuses.has(booking.status as BookingStatus)) {
      current.revenue += booking.totalCost
    }

    pickupPointMap.set(booking.pickupPointId, current)
  })

  const pickupPoints = Array.from(pickupPointMap.values())
    .sort((left, right) => {
      return right.revenue - left.revenue
        || right.bookings - left.bookings
        || left.label.localeCompare(right.label, 'ru')
    })

  const userProfitMap = new Map<string, AdminStatisticsUserProfitItem>()

  revenueBookings.forEach((booking) => {
    if (!booking.administratedById || !booking.administratedBy) {
      return
    }

    const current = userProfitMap.get(booking.administratedById) ?? {
      id: booking.administratedBy.id,
      label: buildFullName(
        booking.administratedBy.name,
        booking.administratedBy.surname,
        booking.administratedBy.patronymic
      ),
      bookings: 0,
      revenue: 0
    }

    current.bookings += 1
    current.revenue += booking.totalCost

    userProfitMap.set(booking.administratedById, current)
  })

  const userProfits = Array.from(userProfitMap.values())
    .sort((left, right) => {
      return right.revenue - left.revenue
        || right.bookings - left.bookings
        || left.label.localeCompare(right.label, 'ru')
    })

  const categoryRevenueMap = new Map<string, AdminStatisticsCategoryRevenueItem>()
  const countedBookings = new Map<string, Set<string>>()

  revenueBookings.forEach((booking) => {
    const rentalDays = getRentalDays(booking.startDate, booking.endDate)

    booking.items.forEach((item) => {
      const subCategory = item.product.subCategory
      const parent = subCategory.category
      const category = categoryRevenueMap.get(parent.id) ?? {
        id: parent.id,
        slug: parent.slug,
        label: parent.name,
        bookings: 0,
        revenue: 0,
        subCategories: []
      }
      const currentSubCategory = category.subCategories.find(entry => entry.id === subCategory.id) ?? {
        id: subCategory.id,
        label: subCategory.name,
        bookings: 0,
        revenue: 0
      }

      if (!category.subCategories.includes(currentSubCategory)) {
        category.subCategories.push(currentSubCategory)
      }

      currentSubCategory.revenue += item.product.dailyPrice * rentalDays * item.quantity
      category.revenue += item.product.dailyPrice * rentalDays * item.quantity
      countUniqueBooking(countedBookings, parent.id, booking.id, () => {
        category.bookings += 1
      })
      countUniqueBooking(countedBookings, subCategory.id, booking.id, () => {
        currentSubCategory.bookings += 1
      })
      categoryRevenueMap.set(parent.id, category)
    })
  })

  const revenueByCategory = Array.from(categoryRevenueMap.values())
    .map(category => ({
      ...category,
      subCategories: category.subCategories.sort(sortByRevenue)
    }))
    .sort(sortByRevenue)

  return {
    overview: {
      totalRevenue,
      totalExpenses,
      currentMonthRevenue,
      previousMonthRevenue,
      revenueGrowth,
      averageCheck,
      totalDeposits,
      totalBookings: bookings.length,
      totalSalesRevenue,
      totalSales: saleOrders.length,
      soldSales: soldOrders.length,
      pendingSales: saleOrders.filter(order => order.status === SaleOrderStatus.SiteRequest).length,
      averageSaleCheck: soldOrders.length
        ? Math.round(totalSalesRevenue / soldOrders.length)
        : 0,
      activeBookings: bookings.filter(booking => activeStatuses.has(booking.status as BookingStatus)).length,
      pendingBookings: bookings.filter(booking => booking.status === BookingStatus.SiteRequest).length,
      completedBookings: bookings.filter(booking => booking.status === BookingStatus.Closed).length,
      overdueBookings: bookings.filter(booking => booking.status === BookingStatus.Overdue).length,
      cancelledBookings: bookings.filter(booking => booking.status === BookingStatus.Cancelled).length
    },
    revenueDynamics,
    revenueByCategory,
    bookingsByStatus,
    pickupPoints,
    userProfits,
    generatedAt: new Date().toISOString()
  }
}
