import type { SaleOrdersTableSortField } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'

export interface SaleOrderSortingStateItem {
  id: SaleOrdersTableSortField
  desc: boolean
}

export interface SaleOrderSortingPresetOption {
  label: string
  value: string
  sorting: SaleOrderSortingStateItem[]
}

export const saleOrderSortingOptions: SaleOrderSortingPresetOption[] = [
  {
    label: 'Сначала новые',
    value: 'createdAt-desc',
    sorting: [
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Сначала старые',
    value: 'createdAt-asc',
    sorting: [
      { id: 'createdAt', desc: false }
    ]
  },
  {
    label: 'Сумма: по убыванию',
    value: 'saleTotalCost-desc',
    sorting: [
      { id: 'saleTotalCost', desc: true },
      { id: 'createdAt', desc: true }
    ]
  },
  {
    label: 'Сумма: по возрастанию',
    value: 'saleTotalCost-asc',
    sorting: [
      { id: 'saleTotalCost', desc: false },
      { id: 'createdAt', desc: true }
    ]
  }
]
