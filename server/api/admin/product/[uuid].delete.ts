import type { AdminProductUpsertResponse } from '#shared/types/admin/product-crud'

import { deleteAdminProduct } from '#server/modules/admin/product-crud/service'

export default defineEventHandler(async (event): Promise<AdminProductUpsertResponse> => {
  const productId = getRouterParam(event, 'uuid')

  return deleteAdminProduct(productId ?? '')
})
