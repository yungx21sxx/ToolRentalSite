import type { AdminSaleOrderFormResponse } from '#shared/types/admin/sale-order-crud'

import { getAdminSaleOrderFormData } from '#server/modules/admin/sale-order-crud/service'

export default defineEventHandler(async (event): Promise<AdminSaleOrderFormResponse> => {
  const query = getQuery(event)
  const saleOrderId = typeof query.id === 'string' ? query.id.trim() || undefined : undefined

  return getAdminSaleOrderFormData(saleOrderId)
})
