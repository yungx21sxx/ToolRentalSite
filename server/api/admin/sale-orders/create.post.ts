import type {
  AdminCreateSaleOrderDto,
  AdminSaleOrderUpsertResponse
} from '#shared/types/admin/sale-order-crud'

import { normalizeAdminCreateSaleOrderPayload } from '#server/modules/admin/sale-order-crud/normalize'
import { createAdminSaleOrder } from '#server/modules/admin/sale-order-crud/service'

export default defineEventHandler(async (event): Promise<AdminSaleOrderUpsertResponse> => {
  const dto = await readBody<AdminCreateSaleOrderDto>(event)

  return createAdminSaleOrder(normalizeAdminCreateSaleOrderPayload(dto))
})
