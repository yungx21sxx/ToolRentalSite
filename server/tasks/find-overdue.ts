import { BookingStatus } from '../../shared/enums/bookings'
import { prisma } from '../shared/prisma'

interface OverdueBookingNotificationCandidate {
  id: string
  customerName: string | null
  customerEmail: string | null
  customerPhone: string | null
  endDate: Date
  totalCost: number
  deposit: number
  pickupPoint: {
    address: string
  }
}

export interface FindOverdueResult {
  updatedCount: number
  checkedAt: Date
  overdueBookings: OverdueBookingNotificationCandidate[]
}

/**
 * Переводит активные брони в Overdue, если срок аренды уже истек.
 */
export async function findOverdueBookings(): Promise<FindOverdueResult> {
  const checkedAt = new Date()
  const overdueBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.InProgress,
      endDate: {
        lt: checkedAt
      }
    },
    select: {
      id: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      endDate: true,
      totalCost: true,
      deposit: true,
      pickupPoint: {
        select: {
          address: true
        }
      }
    }
  })

  const { count } = await prisma.booking.updateMany({
    where: {
      status: BookingStatus.InProgress,
      endDate: {
        lt: checkedAt
      }
    },
    data: {
      status: BookingStatus.Overdue
    }
  })

  return {
    updatedCount: count,
    checkedAt,
    overdueBookings
  }
}
