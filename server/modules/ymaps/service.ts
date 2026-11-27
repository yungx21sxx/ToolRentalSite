import { prisma } from '#server/shared/prisma'
import { getDeliverySettings } from '#server/modules/delivery-settings/service'

export interface DeliveryPoint {
  longitude: number
  latitude: number
}

export interface DeliveryCost {
  rentalPointId: string
  rentalPointLabel: string
  distanceKm: number
  durationMinutes: number
  cost: number
  distanceCost: number
  trafficCost: number
}

interface DrivingRoute {
  distanceKm: number
  durationMinutes: number
}

interface OpenRouteResponse {
  routes?: {
    summary?: {
      distance?: number
      duration?: number
    }
  }[]
}

export async function calculateDeliveryCost(destination: DeliveryPoint): Promise<DeliveryCost> {
  assertCoordinate(destination.longitude, 'Долгота')
  assertCoordinate(destination.latitude, 'Широта')

  const [settings, rentalPoints] = await Promise.all([
    getDeliverySettings(),
    prisma.rentalPoint.findMany({
      where: {
        lat: { not: null },
        lng: { not: null }
      },
      select: {
        id: true,
        label: true,
        lat: true,
        lng: true
      }
    })
  ])

  let nearest: DeliveryCost | null = null

  for (const rentalPoint of rentalPoints) {
    if (rentalPoint.lat === null || rentalPoint.lng === null) {
      continue
    }

    const route = await fetchDrivingRoute(
      {
        longitude: rentalPoint.lng,
        latitude: rentalPoint.lat
      },
      destination
    )

    if (!route) {
      continue
    }

    if (!nearest || route.distanceKm < nearest.distanceKm) {
      const parts = quoteDeliveryParts(route, settings.freeDistanceKm, settings.pricePerKm)

      nearest = {
        rentalPointId: rentalPoint.id,
        rentalPointLabel: rentalPoint.label,
        distanceKm: route.distanceKm,
        durationMinutes: route.durationMinutes,
        cost: parts.cost,
        distanceCost: parts.distanceCost,
        trafficCost: parts.trafficCost
      }
    }
  }

  if (!nearest) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Не удалось посчитать доставку ни от одного пункта выдачи.'
    })
  }

  if (nearest.distanceKm > settings.maxDistanceKm) {
    throw createError({
      statusCode: 422,
      statusMessage: `Доставка дальше ${settings.maxDistanceKm} км не выполняется.`
    })
  }

  return nearest
}

function assertCoordinate(value: number, label: string) {
  if (!Number.isFinite(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }
}

function quoteDeliveryParts(route: DrivingRoute, freeDistanceKm: number, pricePerKm: number) {
  if (route.distanceKm <= freeDistanceKm) {
    return {
      distanceCost: 0,
      trafficCost: 0,
      cost: 0
    }
  }

  const distanceCost = Math.ceil(route.distanceKm - freeDistanceKm) * pricePerKm

  return {
    distanceCost,
    trafficCost: 0,
    cost: distanceCost
  }
}

async function fetchDrivingRoute(origin: DeliveryPoint, destination: DeliveryPoint): Promise<DrivingRoute | null> {
  const apiKey = useRuntimeConfig().orsApiKey

  if (!apiKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Ключ OpenRouteService не настроен.'
    })
  }

  const response = await fetch('https://api.heigit.org/openrouteservice/v2/directions/driving-car', {
    method: 'POST',
    headers: {
      'Authorization': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      coordinates: [
        [origin.longitude, origin.latitude],
        [destination.longitude, destination.latitude]
      ]
    })
  })

  if (!response.ok) {
    console.error('[ors] HTTP', response.status)
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось построить маршрут доставки.'
    })
  }

  const route = readRoute(await response.json() as OpenRouteResponse)

  if (!route) {
    return null
  }

  return {
    distanceKm: Math.round(route.meters / 100) / 10,
    durationMinutes: Math.round(route.seconds / 60 * 10) / 10
  }
}

function readRoute(data: OpenRouteResponse) {
  const distance = data.routes?.[0]?.summary?.distance
  const duration = data.routes?.[0]?.summary?.duration

  if (typeof distance !== 'number' || typeof duration !== 'number') {
    return null
  }

  return {
    meters: distance,
    seconds: duration
  }
}
