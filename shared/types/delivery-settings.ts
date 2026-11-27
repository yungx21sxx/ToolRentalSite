export interface DeliverySettings {
  freeDistanceKm: number
  pricePerKm: number
  maxDistanceKm: number
}

export interface UpdateDeliverySettingsDto {
  freeDistanceKm: number
  pricePerKm: number
  maxDistanceKm: number
}
