import type { ProductTableFetchDto } from '#shared/types/admin/dto/product-table-fetch.dto'
import type { AdminProductTableResponse } from '#shared/types/admin/response/product-table.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminProductsTable(dto: ProductTableFetchDto) {
  return apiFetch<AdminProductTableResponse>('/api/admin/products', {
    method: 'POST',
    body: dto
  })
}
