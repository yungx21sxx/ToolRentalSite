import type { SaleOrdersTableFetchDto } from '#shared/types/admin/dto/sale-orders-table-fetch.dto'
import type { AdminSaleOrderTableResponse } from '#shared/types/admin/response/sale-order-table.response'

import { normalizeSaleOrdersTableFetchDto } from '#server/modules/admin/sale-orders/normalize'
import { getAdminSaleOrdersTable } from '#server/modules/admin/sale-orders/service'

export default defineEventHandler(async (event): Promise<AdminSaleOrderTableResponse> => {
  const dto = await readBody<SaleOrdersTableFetchDto>(event)

  return getAdminSaleOrdersTable(normalizeSaleOrdersTableFetchDto(dto))
})
