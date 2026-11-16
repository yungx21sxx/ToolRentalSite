import type { DeliveryQuoteResponse } from '#shared/types/delivery-quote'

import { calculateDeliveryCost } from '#server/modules/ymaps/service'

export default defineEventHandler(async (event): Promise<DeliveryQuoteResponse> => {
  const body = await readBody<{ longitude?: number, latitude?: number }>(event)
  const quote = await calculateDeliveryCost({
    longitude: Number(body?.longitude),
    latitude: Number(body?.latitude)
  })

  return {
    rentalPointId: quote.rentalPointId,
    rentalPointLabel: quote.rentalPointLabel,
    distanceKm: quote.distanceKm,
    durationMinutes: quote.durationMinutes,
    cost: quote.cost,
    distanceCost: quote.distanceCost,
    trafficCost: quote.trafficCost
  }
})
