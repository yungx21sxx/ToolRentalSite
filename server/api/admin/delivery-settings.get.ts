import type { DeliverySettings } from '#shared/types/delivery-settings'

import { getDeliverySettings } from '#server/modules/delivery-settings/service'

export default defineEventHandler(async (): Promise<DeliverySettings> => {
  return getDeliverySettings()
})
