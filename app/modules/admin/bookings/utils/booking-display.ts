import type { AdminBookingType } from '#shared/types/admin/response/booking-table.response'

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

export function formatShortDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit'
  }).format(new Date(value))
}

export function getBookingTypeLabel(type: AdminBookingType) {
  return type === 'Delivery' ? 'Доставка' : 'Самовывоз'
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
