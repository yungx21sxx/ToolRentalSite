import { BookingStatus } from '#shared/enums/bookings'

export const ADMIN_BOOKINGS_TABLE_KEY = 'admin-bookings-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20

export const adminBookingsTableColumns = [
  {
    accessorKey: 'startDate',
    header: 'Дата начала'
  },
  {
    accessorKey: 'endDate',
    header: 'Дата конца'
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
    accessorKey: 'pickupPointLabel',
    header: 'Пункт выдачи'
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
] as const

export const bookingStatusOptions = [
  { label: 'Все статусы', value: 'all' },
  { label: 'Ожидает', value: BookingStatus.Pending },
  { label: 'Активна', value: BookingStatus.Active },
  { label: 'Отменена', value: BookingStatus.Cancelled },
  { label: 'Завершена', value: BookingStatus.Completed },
  { label: 'Просрочена', value: BookingStatus.Overdue }
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]

export const bookingStatusMap: Record<BookingStatus, { label: string, className: string }> = {
  Pending: {
    label: 'Ожидает',
    className: 'border-warning/30 bg-warning/10 text-warning'
  },
  Active: {
    label: 'Активна',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Cancelled: {
    label: 'Отменена',
    className: 'border-default bg-elevated text-muted'
  },
  Completed: {
    label: 'Завершена',
    className: 'border-success/30 bg-success/10 text-success'
  },
  Overdue: {
    label: 'Просрочена',
    className: 'border-error/30 bg-error/10 text-error'
  }
}
