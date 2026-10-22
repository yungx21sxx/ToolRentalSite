import type { TableColumn } from '@nuxt/ui'
import type { AdminBookingTableRowResponse } from '#shared/types/admin/response/booking-table.response'

import { h } from 'vue'
import { UButton } from '#components'
import { BookingStatus } from '#shared/enums/bookings'

export const ADMIN_BOOKINGS_TABLE_KEY = 'admin-bookings-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20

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
  { label: 'Заявка с сайта', value: BookingStatus.SiteRequest },
  { label: 'В процессе', value: BookingStatus.InProgress },
  { label: 'Забронирована', value: BookingStatus.Booked },
  { label: 'Отменена', value: BookingStatus.Cancelled },
  { label: 'Закрыта', value: BookingStatus.Closed },
  { label: 'Просрочена', value: BookingStatus.Overdue }
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]

export const bookingStatusMap: Record<BookingStatus, { label: string, className: string }> = {
  SiteRequest: {
    label: 'Заявка с сайта',
    className: 'border-warning/30 bg-warning/10 text-warning'
  },
  InProgress: {
    label: 'В процессе',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Booked: {
    label: 'Забронирована',
    className: 'border-info/30 bg-info/10 text-info'
  },
  Cancelled: {
    label: 'Отменена',
    className: 'border-default bg-elevated text-muted'
  },
  Closed: {
    label: 'Закрыта',
    className: 'border-success/30 bg-success/10 text-success'
  },
  Overdue: {
    label: 'Просрочена',
    className: 'border-error/30 bg-error/10 text-error'
  }
}
