import type { AdminProductFormResponse } from '#shared/types/admin/product-crud'

import { getAdminProductFormData } from '#server/modules/admin/product-crud/service'

export default defineEventHandler(async (event): Promise<AdminProductFormResponse> => {
  const query = getQuery(event)
  const productId = typeof query.id === 'string' ? query.id.trim() || undefined : undefined

  return getAdminProductFormData(productId)
})
