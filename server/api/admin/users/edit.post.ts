import type {
  AdminEditUserDto,
  AdminUserUpsertResponse
} from '#shared/types/admin/user-crud'

import { normalizeAdminEditUserPayload } from '#server/modules/admin/users/user-form.normalize'
import { updateAdminUser } from '#server/modules/admin/users/user-form.service'

export default defineEventHandler(async (event): Promise<AdminUserUpsertResponse> => {
  const dto = await readBody<AdminEditUserDto>(event)
  const payload = normalizeAdminEditUserPayload(dto)
  const sessionUser = event.context.user

  return updateAdminUser(payload, sessionUser?.id ?? null)
})
