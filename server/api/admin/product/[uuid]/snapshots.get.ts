import type { ProductSnapshotsResponse } from '#shared/types/admin/response/product-snapshots.response'

import { listProductSnapshots } from '#server/modules/admin/product-snapshot/snapshots-query'
import { prisma } from '#server/shared/prisma'

export default defineEventHandler(async (event): Promise<ProductSnapshotsResponse> => {
  const productId = getRouterParam(event, 'uuid')?.trim()

  if (!productId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор товара'
    })
  }

  const product = await prisma.product.findUnique({
    where: {
      id: productId
    },
    select: {
      id: true
    }
  })

  if (!product) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Товар не найден'
    })
  }

  const query = getQuery(event)
  const page = Number(query.page ?? 1)
  const pageSize = Number(query.pageSize ?? 10)

  return listProductSnapshots(productId, {
    page,
    pageSize
  })
})
