import type { BookingStatus } from '#shared/enums/bookings'
import type { SaleOrderStatus } from '#shared/enums/sale-orders'

import { bookingStatusLabel, saleOrderStatusLabel } from '#shared/orders/status'

export interface StatusBadge {
  label: string
  className: string
}

const fallbackStatus: StatusBadge = {
  label: '',
  className: 'border-default bg-neutral-100 text-muted'
}

function badge(label: string, className: string): StatusBadge {
  return { label, className }
}

export const bookingStatusMap: Record<BookingStatus, StatusBadge> = {
  SiteRequest: badge(bookingStatusLabel.SiteRequest, 'border-warning/30 bg-warning/10 text-warning'),
  InProgress: badge(bookingStatusLabel.InProgress, 'border-primary/20 bg-primary/10 text-primary'),
  Booked: badge(bookingStatusLabel.Booked, 'border-info/30 bg-info/10 text-info'),
  Cancelled: badge(bookingStatusLabel.Cancelled, 'border-default bg-elevated text-muted'),
  Closed: badge(bookingStatusLabel.Closed, 'border-success/30 bg-success/10 text-success'),
  Overdue: badge(bookingStatusLabel.Overdue, 'border-error/30 bg-error/10 text-error')
}

export const saleOrderStatusMap: Record<SaleOrderStatus, StatusBadge> = {
  SiteRequest: badge(saleOrderStatusLabel.SiteRequest, 'border-warning/30 bg-warning/10 text-warning'),
  Sold: badge(saleOrderStatusLabel.Sold, 'border-success/30 bg-success/10 text-success')
}

export function getBookingStatus(status: string): StatusBadge {
  return bookingStatusMap[status as BookingStatus] ?? {
    ...fallbackStatus,
    label: status
  }
}

export function getSaleOrderStatus(status: string): StatusBadge {
  return saleOrderStatusMap[status as SaleOrderStatus] ?? {
    ...fallbackStatus,
    label: status
  }
}
