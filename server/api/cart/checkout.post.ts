import type { SessionUser } from '#server/modules/checkout/types'
import type { CheckoutDto } from '#shared/types/client/dto/checkout.dto'

import { createCheckoutBooking } from '#server/modules/checkout/service'

export default defineEventHandler(async (event) => {
  const dto = await readBody<CheckoutDto>(event)
  const sessionUser = event.context.user as SessionUser | undefined

  return createCheckoutBooking({
    dto,
    sessionUserId: sessionUser?.id ?? null
  })
})
