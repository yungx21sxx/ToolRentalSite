import type { AdminBookingType } from '#shared/types/admin/response/booking-table.response'

import { getOrderTypeLabel } from '#shared/orders/status'
import { formatDateTime, formatShortDate, formatShortDateTime } from '~/common/utils/dates'

export { formatDateTime as formatDate, formatShortDate, formatShortDateTime }

export function getBookingTypeLabel(type: AdminBookingType) {
  return getOrderTypeLabel(type)
}

export function getCustomerInitials(fullName: string) {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!parts.length) {
    return '??'
  }

  return parts.map(part => part[0]?.toUpperCase() ?? '').join('')
}

export function getReturnLabel(value: string) {
  const target = new Date(value)
  const now = new Date()

  const targetDate = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffInDays = Math.round((targetDate.getTime() - currentDate.getTime()) / 86400000)

  if (diffInDays === 0) {
    return 'возврат сегодня'
  }

  if (diffInDays === 1) {
    return 'возврат завтра'
  }

  if (diffInDays === -1) {
    return 'возврат вчера'
  }

  return `возврат ${formatShortDate(value)}`
}
