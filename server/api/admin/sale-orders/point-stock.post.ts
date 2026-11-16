import type {
  AdminSalePointStockRequest,
  AdminSalePointStockResponse
} from '#shared/types/admin/sale-order-crud'

import { getSalePointStocks } from '#server/modules/admin/sale-order-crud/service'

export default defineEventHandler(async (event): Promise<AdminSalePointStockResponse> => {
  const dto = await readBody<AdminSalePointStockRequest>(event)
  const pickupPointId = dto?.pickupPointId?.trim()
  const productIds = Array.isArray(dto?.productIds)
    ? dto.productIds.filter(productId => typeof productId === 'string')
    : []

  if (!pickupPointId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите пункт выдачи.'
    })
  }

  return {
    items: await getSalePointStocks(pickupPointId, productIds)
  }
})
