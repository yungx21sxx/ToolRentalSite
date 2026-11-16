import type { TableColumn } from '@nuxt/ui'
import type { AdminBookingTableRowResponse } from '#shared/types/admin/response/booking-table.response'

import { h } from 'vue'
import { UButton } from '#components'
import { BookingStatus } from '#shared/enums/bookings'
import { bookingStatusMap } from '~/common/orders/status'

export { bookingStatusMap }

export const ADMIN_BOOKINGS_TABLE_KEY = 'admin-bookings-table'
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

export const adminBookingsTableColumns: TableColumn<AdminBookingTableRowResponse>[] = [
  {
    accessorKey: 'createdAt',
    header: createSortableHeader('Дата создания')
  },
  {
    accessorKey: 'startDate',
    header: createSortableHeader('Дата начала')
  },
  {
    accessorKey: 'endDate',
    header: createSortableHeader('Дата конца')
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
    accessorKey: 'deposit',
    header: 'Залог'
  },
  {
    accessorKey: 'closeDate',
    header: 'Дата закрытия'
  },
  {
    accessorKey: 'productShortName',
    header: 'Товар'
  },
  {
    accessorKey: 'actions',
    header: ''
  }
]

export const bookingStatusOptions = [
  { label: 'Все статусы', value: 'all' },
  ...Object.values(BookingStatus).map(value => ({
    label: bookingStatusMap[value].label,
    value
  }))
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]
