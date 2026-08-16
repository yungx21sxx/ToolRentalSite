import { bookingStatusMap, bookingStatusOptions, pageSizeOptions } from './booking-table'

export const ADMIN_PRODUCT_BOOKINGS_TABLE_KEY = 'admin-product-bookings-table'
export const DEFAULT_PRODUCT_BOOKINGS_PAGE = 1
export const DEFAULT_PRODUCT_BOOKINGS_PAGE_SIZE = 20

export const adminProductBookingsTableColumns = [
  {
    accessorKey: 'createdAt',
    header: 'Дата создания'
  },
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
    accessorKey: 'actions',
    header: ''
  }
] as const

export {
  bookingStatusMap,
  bookingStatusOptions,
  pageSizeOptions
}
