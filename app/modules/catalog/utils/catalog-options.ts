import type { OrderType, SortByOption } from '#shared/types/client/dto/catalog-fetch.dto'

export interface OrderTypeOptionItem {
  label: string
  value: OrderType
}

export interface SortOptionItem {
  label: string
  value: SortByOption
}

export const orderTypeOptions: OrderTypeOptionItem[] = [
  {
    label: 'Самовывоз',
    value: 'self-pickup'
  },
  {
    label: 'Доставка',
    value: 'delivery'
  }
]

export const sortOptions: SortOptionItem[] = [
  {
    label: 'По умолчанию',
    value: 'default'
  },
  {
    label: 'Сначала дешевле',
    value: 'price-asc'
  },
  {
    label: 'Сначала дороже',
    value: 'price-desc'
  },
  {
    label: 'По алфавиту А-Я',
    value: 'alphabet-asc'
  },
  {
    label: 'По алфавиту Я-А',
    value: 'alphabet-desc'
  }
]
