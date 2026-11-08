import type { TableColumn } from '@nuxt/ui'
import type { AdminProductTableRowResponse } from '#shared/types/admin/response/product-table.response'

import { h } from 'vue'
import { UButton } from '#components'

export const ADMIN_PRODUCTS_TABLE_KEY = 'admin-products-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const SEARCH_DEBOUNCE_MS = 300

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

export const adminProductsTableColumns: TableColumn<AdminProductTableRowResponse>[] = [
  {
    accessorKey: 'createdAt',
    header: createSortableHeader('Дата создания')
  },
  {
    accessorKey: 'name',
    header: createSortableHeader('Товар')
  },
  {
    accessorKey: 'categoryName',
    header: 'Категория'
  },
  {
    accessorKey: 'rentalPointLabels',
    header: 'Пункты проката'
  },
  {
    accessorKey: 'forRent',
    header: 'Аренда'
  },
  {
    accessorKey: 'forSale',
    header: 'Продажа'
  },
  {
    accessorKey: 'dailyPrice',
    header: createSortableHeader('Цена аренды')
  },
  {
    accessorKey: 'salePrice',
    header: createSortableHeader('Цена продажи')
  },
  {
    accessorKey: 'saleStock',
    header: createSortableHeader('Остаток продажи')
  },
  {
    accessorKey: 'purchasePrice',
    header: createSortableHeader('Себестоимость')
  },
  {
    accessorKey: 'availableQuantity',
    header: 'Остаток аренды'
  },
  {
    accessorKey: 'bookingsCount',
    header: createSortableHeader('Брони')
  },
  {
    accessorKey: 'profit',
    header: createSortableHeader('Прибыль')
  },
  {
    accessorKey: 'actions',
    header: ''
  }
] as const

export const adminProductColumnOptions = [
  { id: 'createdAt', label: 'Дата создания' },
  { id: 'name', label: 'Товар' },
  { id: 'categoryName', label: 'Категория' },
  { id: 'rentalPointLabels', label: 'Пункты проката' },
  { id: 'forRent', label: 'Аренда' },
  { id: 'forSale', label: 'Продажа' },
  { id: 'dailyPrice', label: 'Цена аренды' },
  { id: 'salePrice', label: 'Цена продажи' },
  { id: 'saleStock', label: 'Остаток продажи' },
  { id: 'purchasePrice', label: 'Себестоимость' },
  { id: 'availableQuantity', label: 'Остаток аренды' },
  { id: 'bookingsCount', label: 'Брони' },
  { id: 'profit', label: 'Прибыль' }
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]
