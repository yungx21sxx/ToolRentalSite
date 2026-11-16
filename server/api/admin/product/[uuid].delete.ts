import type { AdminProductUpsertResponse } from '#shared/types/admin/product-crud'

import { deleteAdminProduct } from '#server/modules/admin/product-crud/service'

export default defineEventHandler(async (event): Promise<AdminProductUpsertResponse> => {
  const productId = getRouterParam(event, 'uuid')
  const sessionUser = event.context.user

  return deleteAdminProduct(productId ?? '', sessionUser?.id ?? null)
})
