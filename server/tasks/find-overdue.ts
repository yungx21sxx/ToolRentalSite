import { BookingStatus } from '../../shared/enums/bookings'
import { prisma } from '../shared/prisma'

export interface FindOverdueResult {
  updatedCount: number
  checkedAt: Date
}

/**
 * Переводит активные брони в Overdue, если срок аренды уже истек.
 */
export async function findOverdueBookings(): Promise<FindOverdueResult> {
  const checkedAt = new Date()

  const { count } = await prisma.booking.updateMany({
    where: {
      status: BookingStatus.Active,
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
    checkedAt
  }
}
