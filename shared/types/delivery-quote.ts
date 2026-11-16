export interface DeliveryQuoteResponse {
  rentalPointId: string
  rentalPointLabel: string
  distanceKm: number
  durationMinutes: number
  cost: number
  distanceCost: number
  trafficCost: number
}

export interface DeliveryQuote extends DeliveryQuoteResponse {
  address: string
  latitude: number
  longitude: number
}
