import type { LkOrderResponse } from '#shared/types/client/response/lk-order.response'
import type { LkPurchaseResponse } from '#shared/types/client/response/lk-purchase.response'

import { getOrderTypeLabel } from '#shared/orders/status'
import { getBookingStatus, getSaleOrderStatus } from '~/common/orders/status'
import { formatDateRange, formatLongDateTime } from '~/common/utils/dates'

export function getRentStatus(status: string) {
  return getBookingStatus(status)
}

export function getPurchaseStatus(status: string) {
  return getSaleOrderStatus(status)
}

export { getOrderTypeLabel }

export function formatOrderDates(order: LkOrderResponse) {
  return formatDateRange({
    startDate: new Date(order.startDate),
    endDate: new Date(order.endDate),
    emptyLabel: 'Даты не выбраны',
    month: 'long'
  })
}

export function formatCreatedAt(value: string) {
  return formatLongDateTime(value)
}

export function purchaseTotal(order: LkPurchaseResponse) {
  const goodsTotal = order.saleAmount > 0 ? order.saleTotalCost : order.totalCost

  return goodsTotal + order.deliveryCost
}
