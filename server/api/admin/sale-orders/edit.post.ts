import type {
  AdminEditSaleOrderDto,
  AdminSaleOrderUpsertResponse
} from '#shared/types/admin/sale-order-crud'

import { normalizeAdminEditSaleOrderPayload } from '#server/modules/admin/sale-order-crud/normalize'
import { updateAdminSaleOrder } from '#server/modules/admin/sale-order-crud/service'

export default defineEventHandler(async (event): Promise<AdminSaleOrderUpsertResponse> => {
  const dto = await readBody<AdminEditSaleOrderDto>(event)
  const sessionUser = event.context.user

  return updateAdminSaleOrder(normalizeAdminEditSaleOrderPayload(dto), sessionUser?.id ?? null)
})
