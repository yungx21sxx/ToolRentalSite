import type { DeliverySettings, UpdateDeliverySettingsDto } from '#shared/types/delivery-settings'

import { prisma } from '#server/shared/prisma'

const DEFAULT_SETTINGS: DeliverySettings = {
  freeDistanceKm: 5,
  pricePerKm: 50,
  maxDistanceKm: 30
}

function toSettings(row: {
  freeDistanceKm: number
  pricePerKm: number
  maxDistanceKm: number
}): DeliverySettings {
  return {
    freeDistanceKm: row.freeDistanceKm,
    pricePerKm: row.pricePerKm,
    maxDistanceKm: row.maxDistanceKm
  }
}

export async function getDeliverySettings(): Promise<DeliverySettings> {
  const existing = await prisma.deliverySettings.findUnique({
    where: { id: 1 }
  })

  if (existing) {
    return toSettings(existing)
  }

  const created = await prisma.deliverySettings.create({
    data: {
      id: 1,
      ...DEFAULT_SETTINGS
    }
  })

  return toSettings(created)
}

export async function updateDeliverySettings(payload: UpdateDeliverySettingsDto): Promise<DeliverySettings> {
  const updated = await prisma.deliverySettings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      freeDistanceKm: payload.freeDistanceKm,
      pricePerKm: payload.pricePerKm,
      maxDistanceKm: payload.maxDistanceKm
    },
    update: {
      freeDistanceKm: payload.freeDistanceKm,
      pricePerKm: payload.pricePerKm,
      maxDistanceKm: payload.maxDistanceKm
    }
  })

  return toSettings(updated)
}

export function normalizeDeliverySettingsPayload(dto: UpdateDeliverySettingsDto): UpdateDeliverySettingsDto {
  const freeDistanceKm = Number(dto.freeDistanceKm)
  const pricePerKm = Number(dto.pricePerKm)
  const maxDistanceKm = Number(dto.maxDistanceKm)

  if (!Number.isFinite(freeDistanceKm) || freeDistanceKm < 0 || !Number.isInteger(freeDistanceKm)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Бесплатные километры должны быть целым числом ≥ 0.'
    })
  }

  if (!Number.isFinite(pricePerKm) || pricePerKm < 0 || !Number.isInteger(pricePerKm)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Стоимость километра должна быть целым числом ≥ 0.'
    })
  }

  if (!Number.isFinite(maxDistanceKm) || maxDistanceKm < 1 || !Number.isInteger(maxDistanceKm)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Максимальная дистанция должна быть целым числом ≥ 1.'
    })
  }

  if (freeDistanceKm > maxDistanceKm) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Бесплатные километры не могут быть больше максимальной дистанции.'
    })
  }

  return {
    freeDistanceKm,
    pricePerKm,
    maxDistanceKm
  }
}
