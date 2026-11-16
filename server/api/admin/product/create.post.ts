import type {
  AdminCreateProductDto,
  AdminProductUpsertResponse
} from '#shared/types/admin/product-crud'

import { normalizeAdminCreateProductPayload } from '#server/modules/admin/product-crud/normalize'
import { createAdminProduct } from '#server/modules/admin/product-crud/service'

export default defineEventHandler(async (event): Promise<AdminProductUpsertResponse> => {
  const dto = await readBody<AdminCreateProductDto>(event)
  const payload = normalizeAdminCreateProductPayload(dto)
  const sessionUser = event.context.user

  return createAdminProduct(payload, sessionUser?.id ?? null)
})
