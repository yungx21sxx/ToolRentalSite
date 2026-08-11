import { Prisma } from '../../prisma/generated/client'

import { prisma } from '../shared/prisma'

function isMissingBookingItemTableError(error: unknown) {
  if (!(error instanceof Error)) {
    return false
  }

  return error.message.includes('no such table: BookingItem')
}

interface BookingAvailabilityParams {
  productIds: string[]
  rentalPointId: string | null
  parsedStartDate: Date
  parsedEndDate: Date
}

interface BookingCountRow {
  productId: string
  bookedQuantity: number
}

export async function getConfirmedBookingsByProductIds({
  productIds,
  rentalPointId,
  parsedStartDate,
  parsedEndDate
}: BookingAvailabilityParams) {
  if (productIds.length === 0) {
    return new Map<string, number>()
  }

  try {
    const bookingCounts = await prisma.$queryRaw<BookingCountRow[]>`
      SELECT
        bi."productId",
        COALESCE(SUM(bi."quantity"), 0) as "bookedQuantity"
      FROM "BookingItem" bi
      INNER JOIN "Booking" b ON b."id" = bi."bookingId"
      WHERE b."status" = 'Confirmed'
        AND bi."productId" IN (${Prisma.join(productIds)})
        ${rentalPointId ? Prisma.sql`AND b."pickupPointId" = ${rentalPointId}` : Prisma.empty}
        AND b."startDate" < ${parsedEndDate}
        AND b."endDate" > ${parsedStartDate}
      GROUP BY bi."productId"
    `

    return new Map(
      bookingCounts.map(bookingRow => [bookingRow.productId, Number(bookingRow.bookedQuantity)])
    )
  } catch (error) {
    if (!isMissingBookingItemTableError(error)) {
      throw error
    }

    const legacyBookingCounts = await prisma.$queryRaw<BookingCountRow[]>`
      SELECT
        b."productId" as "productId",
        COUNT(*) as "bookedQuantity"
      FROM "Booking" b
      WHERE b."status" = 'Confirmed'
        AND b."productId" IN (${Prisma.join(productIds)})
        ${rentalPointId ? Prisma.sql`AND b."pickupPointId" = ${rentalPointId}` : Prisma.empty}
        AND b."startDate" < ${parsedEndDate}
        AND b."endDate" > ${parsedStartDate}
      GROUP BY b."productId"
    `

    return new Map(
      legacyBookingCounts.map(bookingRow => [bookingRow.productId, Number(bookingRow.bookedQuantity)])
    )
  }
}
