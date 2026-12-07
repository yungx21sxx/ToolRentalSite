import type { AdminSaleOrderType } from '#shared/types/admin/response/sale-order-table.response'

import { getOrderTypeLabel } from '#shared/orders/status'
import { formatDateTime } from '~/common/utils/dates'

export { formatDateTime as formatDate }

export function getSaleOrderTypeLabel(type: AdminSaleOrderType) {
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
