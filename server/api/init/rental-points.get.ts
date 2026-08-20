import type { RentalPoint } from '#shared/config/rental-points'
import { prisma } from '#server/shared/prisma'

export default defineEventHandler(async (event) => {
  const rentalPoints = await prisma.rentalPoint.findMany()
  return rentalPoints.map(point => ({
    id: point.id,
    label: point.label,
    address: point.address
  })) as RentalPoint[]
})
