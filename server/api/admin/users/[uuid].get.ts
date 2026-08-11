import type { AdminUserInfoResponse } from '#shared/types/admin/response/user-info.response'

import { getAdminUserInfo } from '#server/modules/admin/users/service'

export default defineEventHandler(async (event): Promise<AdminUserInfoResponse> => {
  const userId = getRouterParam(event, 'uuid')?.trim()

  if (!userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор пользователя.'
    })
  }

  return getAdminUserInfo(userId)
})
