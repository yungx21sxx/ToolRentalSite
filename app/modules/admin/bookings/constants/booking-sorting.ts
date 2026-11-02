import type { BookingsTableSortField } from '#shared/types/admin/dto/bookings-table-fetch.dto'

export interface BookingSortingStateItem {
  id: BookingsTableSortField
  desc: boolean
}

export interface BookingSortingPresetOption {
  label: string
  value: string
  sorting: BookingSortingStateItem[]
}

export const bookingSortingOptions: BookingSortingPresetOption[] = [
  {
    label: 'Сначала новые',
    value: 'createdAt-desc',
    sorting: [
      { id: 'createdAt', desc: true },
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false }
    ]
  },
  {
    label: 'Сначала старые',
    value: 'createdAt-asc',
    sorting: [
      { id: 'createdAt', desc: false },
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false }
    ]
  },
  {
    label: 'Дата начала: по возрастанию',
    value: 'startDate-asc',
    sorting: [
      { id: 'startDate', desc: false },
      { id: 'endDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата начала: по убыванию',
    value: 'startDate-desc',
    sorting: [
      { id: 'startDate', desc: true },
      { id: 'endDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата конца: по возрастанию',
    value: 'endDate-asc',
    sorting: [
      { id: 'endDate', desc: false },
      { id: 'startDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Дата конца: по убыванию',
    value: 'endDate-desc',
    sorting: [
      { id: 'endDate', desc: true },
      { id: 'startDate', desc: false },
      { id: 'createdAt', desc: true }
    ]
  }
]
