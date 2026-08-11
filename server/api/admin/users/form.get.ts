import type { AdminUserFormResponse } from '#shared/types/admin/user-crud'

import { getAdminUserFormData } from '#server/modules/admin/users/user-form.service'

export default defineEventHandler(async (event): Promise<AdminUserFormResponse> => {
  const query = getQuery(event)
  const userId = typeof query.id === 'string' ? query.id : undefined

  return getAdminUserFormData(userId)
})
