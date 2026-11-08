import type { SaleOrdersTableFetchDto } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import type { AdminSaleOrderTableResponse } from '#shared/types/admin/response/sale-order-table.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminSaleOrdersTable(dto: SaleOrdersTableFetchDto) {
  return apiFetch<AdminSaleOrderTableResponse>('/api/admin/sale-orders', {
    method: 'POST',
    body: dto
  })
}
