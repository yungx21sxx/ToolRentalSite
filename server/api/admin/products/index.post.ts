import type { ProductTableFetchDto } from '#shared/types/admin/dto/product-table-fetch.dto'
import type { AdminProductTableResponse } from '#shared/types/admin/response/product-table.response'

import { getAdminProductsTable } from '#server/modules/admin/product-overview/service'

export default defineEventHandler(async (event): Promise<AdminProductTableResponse> => {
  const dto = await readBody<ProductTableFetchDto>(event)

  return getAdminProductsTable(dto)
})
