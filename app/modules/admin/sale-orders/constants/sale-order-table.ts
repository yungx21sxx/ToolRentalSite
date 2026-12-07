import type { TableColumn } from '@nuxt/ui'
import type { AdminSaleOrderTableRowResponse } from '#shared/types/admin/response/sale-order-table.response'

import { h } from 'vue'
import { UButton } from '#components'
import { SaleOrderStatus } from '#shared/enums/sale-orders'
import { saleOrderStatusMap } from '~/common/orders/status'

export { saleOrderStatusMap }

export const ADMIN_SALE_ORDERS_TABLE_KEY = 'admin-sale-orders-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const SEARCH_DEBOUNCE_MS = 350

export const productSearchTypeOptions = [
  { label: 'Название', value: 'name' },
  { label: 'Артикул', value: 'sku' }
]

export const clientSearchTypeOptions = [
  { label: 'ФИО', value: 'full-name' },
  { label: 'Телефон', value: 'phone' }
]

function createSortableHeader(label: string) {
  return ({ column }: { column: { getIsSorted: () => false | 'asc' | 'desc', toggleSorting: (desc?: boolean) => void } }) => {
    const isSorted = column.getIsSorted()

    return h(UButton, {
      color: 'neutral',
      variant: 'ghost',
      label,
      icon: isSorted
        ? isSorted === 'asc'
          ? 'i-lucide-arrow-up-narrow-wide'
          : 'i-lucide-arrow-down-wide-narrow'
        : 'i-lucide-arrow-up-down',
      class: '-mx-2.5',
      onClick: () => column.toggleSorting(column.getIsSorted() === 'asc')
    })
  }
}

export const adminSaleOrdersTableColumns: TableColumn<AdminSaleOrderTableRowResponse>[] = [
  {
    accessorKey: 'createdAt',
    header: createSortableHeader('Дата создания')
  },
  {
    accessorKey: 'userFullName',
    header: 'Клиент'
  },
  {
    accessorKey: 'phone',
    header: 'Телефон'
  },
  {
    accessorKey: 'type',
    header: 'Тип'
  },
  {
    accessorKey: 'pickupPointLabel',
    header: 'Получение'
  },
  {
    accessorKey: 'status',
    header: 'Статус'
  },
  {
    accessorKey: 'totalCost',
    header: 'Итоговая стоимость'
  },
  {
    accessorKey: 'products',
    header: 'Товар'
  },
  {
    id: 'actions',
    header: ''
  }
]

export const saleOrderStatusOptions = [
  { label: 'Все статусы', value: 'all' },
  ...Object.values(SaleOrderStatus).map(value => ({
    label: saleOrderStatusMap[value].label,
    value
  }))
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]
