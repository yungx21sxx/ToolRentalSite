import { prisma } from '#server/shared/prisma'

const FREE_DELIVERY_DISTANCE_KM = 5
const MAX_DELIVERY_DISTANCE_KM = 30
const DELIVERY_PRICE_PER_KM = 200
const CITY_SPEED_KMH = 15
const TRAFFIC_PRICE_PER_MINUTE = 15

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

  const rentalPoints = await prisma.rentalPoint.findMany({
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
      const parts = quoteDeliveryParts(route)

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

  if (nearest.distanceKm > MAX_DELIVERY_DISTANCE_KM) {
    throw createError({
      statusCode: 422,
      statusMessage: `Доставка дальше ${MAX_DELIVERY_DISTANCE_KM} км не выполняется.`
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

function quoteDeliveryParts(route: DrivingRoute) {
  if (route.distanceKm <= FREE_DELIVERY_DISTANCE_KM) {
    return {
      distanceCost: 0,
      trafficCost: 0,
      cost: 0
    }
  }

  const paidKm = Math.ceil(route.distanceKm - FREE_DELIVERY_DISTANCE_KM)
  const normalMinutes = route.distanceKm / CITY_SPEED_KMH * 60
  const delayMinutes = Math.max(0, route.durationMinutes - normalMinutes)
  const distanceCost = paidKm * DELIVERY_PRICE_PER_KM
  const trafficCost = Math.ceil(delayMinutes) * TRAFFIC_PRICE_PER_MINUTE

  return {
    distanceCost,
    trafficCost,
    cost: distanceCost + trafficCost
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

  const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car', {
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
