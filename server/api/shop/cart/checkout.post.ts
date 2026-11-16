import type { SessionUser } from '#server/modules/checkout/types'
import type { ShopCheckoutDto } from '#shared/types/client/dto/shop-checkout.dto'

import { createCheckoutSaleOrder } from '#server/modules/checkout/sale-service'

export default defineEventHandler(async (event) => {
  const dto = await readBody<ShopCheckoutDto>(event)
  const sessionUser = event.context.user as SessionUser | undefined

  return createCheckoutSaleOrder({
    dto,
    sessionUserId: sessionUser?.id ?? null
  })
})
