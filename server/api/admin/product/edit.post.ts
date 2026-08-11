import type {
  AdminEditProductDto,
  AdminProductUpsertResponse
} from '#shared/types/admin/product-crud'

import { normalizeAdminEditProductPayload } from '#server/modules/admin/product-crud/normalize'
import { updateAdminProduct } from '#server/modules/admin/product-crud/service'

export default defineEventHandler(async (event): Promise<AdminProductUpsertResponse> => {
  const dto = await readBody<AdminEditProductDto>(event)
  const payload = normalizeAdminEditProductPayload(dto)

  return updateAdminProduct(payload)
})
