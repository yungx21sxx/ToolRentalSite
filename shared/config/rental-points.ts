export interface RentalPoint {
  id: string
  label: string
  address: string
  workHours: string
}

export interface RentalPointOption {
  label: string
  value: string
}

export const rentalPoints: RentalPoint[] = [
  {
    id: 'suvorova-171',
    label: 'Суворова, 171',
    address: 'Пенза, ул. Суворова, 171',
    workHours: 'Ежедневно с 8:00 до 20:00'
  },
  {
    id: 'tereshkovoy-19',
    label: 'Терешковой, 19',
    address: 'Пенза, ул. Терешковой, 19',
    workHours: 'Ежедневно с 9:00 до 21:00'
  },
  {
    id: 'prospekt-pobedy-88',
    label: 'Пр. Победы, 88',
    address: 'Пенза, пр. Победы, 88',
    workHours: 'Ежедневно с 8:30 до 20:30'
  }
]
