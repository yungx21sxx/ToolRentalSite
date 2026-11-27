import type { DeliverySettings, UpdateDeliverySettingsDto } from '#shared/types/delivery-settings'

import {
  normalizeDeliverySettingsPayload,
  updateDeliverySettings
} from '#server/modules/delivery-settings/service'
import { SCOPES } from '#shared/auth/scopes'

export default defineEventHandler(async (event): Promise<DeliverySettings> => {
  const user = event.context.user

  if (!user || user.role !== SCOPES.ADMIN) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Только администратор может менять настройки доставки.'
    })
  }

  const dto = await readBody<UpdateDeliverySettingsDto>(event)
  const payload = normalizeDeliverySettingsPayload(dto)

  return updateDeliverySettings(payload)
})
