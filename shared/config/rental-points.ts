export interface RentalPoint {
  id: string
  label: string
  address: string
}

export interface RentalPointOption {
  label: string
  value: string
}

export const rentalPoints: RentalPoint[] = [
  {
    id: 'shirokay-23/1a',
    label: 'Широкая улица, 23/1А',
    address: 'Cтаница Новотитаровская, Широкая улица, 23/1А'
  }
]

export const DEFAULT_RENTAL_POINT_ID = rentalPoints[0]?.id ?? null
