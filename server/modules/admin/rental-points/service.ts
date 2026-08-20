import type {
  NormalizedAdminCreateRentalPointPayload
} from '#server/modules/admin/rental-points/types'
import type {
  AdminDeleteRentalPointResponse,
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'

import { prisma } from '#server/shared/prisma'

export async function createAdminRentalPoint(
  payload: NormalizedAdminCreateRentalPointPayload
): Promise<AdminRentalPointResponse> {
  const rentalPoint = await prisma.rentalPoint.create({
    data: {
      label: payload.label,
      address: payload.address
    },
    select: {
      id: true,
      label: true,
      address: true
    }
  })

  return rentalPoint
}

export async function deleteAdminRentalPoint(
  rentalPointId: string
): Promise<AdminDeleteRentalPointResponse> {
  const rentalPoint = await prisma.rentalPoint.findUnique({
    where: {
      id: rentalPointId
    },
    select: {
      id: true,
      bookings: {
        take: 1,
        select: {
          id: true
        }
      }
    }
  })

  if (!rentalPoint) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пункт проката не найден.'
    })
  }

  if (rentalPoint.bookings.length > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя удалить пункт проката, к которому уже привязаны бронирования.'
    })
  }

  await prisma.rentalPoint.delete({
    where: {
      id: rentalPoint.id
    }
  })

  return {
    id: rentalPoint.id
  }
}
