import { BookingStatus } from '../enums/bookings'
import { SaleOrderStatus } from '../enums/sale-orders'

export const bookingStatusLabel: Record<BookingStatus, string> = {
  [BookingStatus.SiteRequest]: 'Заявка с сайта',
  [BookingStatus.InProgress]: 'В процессе',
  [BookingStatus.Booked]: 'Забронирована',
  [BookingStatus.Cancelled]: 'Отменена',
  [BookingStatus.Closed]: 'Закрыта',
  [BookingStatus.Overdue]: 'Просрочена'
}

export const saleOrderStatusLabel: Record<SaleOrderStatus, string> = {
  [SaleOrderStatus.SiteRequest]: 'Заявка с сайта',
  [SaleOrderStatus.Sold]: 'Продано'
}

export const orderTypeLabel = {
  Delivery: 'Доставка',
  SelfPickup: 'Самовывоз'
} as const

export function getOrderTypeLabel(type: string) {
  return orderTypeLabel[type as keyof typeof orderTypeLabel] ?? type
}
