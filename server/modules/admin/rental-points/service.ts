import type {
  NormalizedAdminCreateRentalPointPayload
} from '#server/modules/admin/rental-points/types'
import type {
  AdminDeleteRentalPointResponse,
  AdminRentalPointResponse
} from '#shared/types/admin/rental-point-crud'

import { prisma } from '#server/shared/prisma'

const rentalPointSelect = {
  id: true,
  label: true,
  address: true,
  lat: true,
  lng: true
} as const

export async function createAdminRentalPoint(
  payload: NormalizedAdminCreateRentalPointPayload
): Promise<AdminRentalPointResponse> {
  const rentalPoint = await prisma.rentalPoint.create({
    data: {
      label: payload.label,
      address: payload.address,
      lat: payload.lat,
      lng: payload.lng
    },
    select: rentalPointSelect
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

export async function updateAdminRentalPoint(
  rentalPointId: string,
  payload: NormalizedAdminCreateRentalPointPayload
): Promise<AdminRentalPointResponse> {
  const rentalPoint = await prisma.rentalPoint.findUnique({
    where: {
      id: rentalPointId
    },
    select: {
      id: true
    }
  })

  if (!rentalPoint) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пункт проката не найден.'
    })
  }

  return prisma.rentalPoint.update({
    where: {
      id: rentalPoint.id
    },
    data: {
      label: payload.label,
      address: payload.address,
      lat: payload.lat,
      lng: payload.lng
    },
    select: rentalPointSelect
  })
}
