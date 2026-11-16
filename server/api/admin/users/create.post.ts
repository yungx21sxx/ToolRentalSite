import type {
  AdminCreateUserDto,
  AdminUserUpsertResponse
} from '#shared/types/admin/user-crud'

import { normalizeAdminCreateUserPayload } from '#server/modules/admin/users/user-form.normalize'
import { createAdminUser } from '#server/modules/admin/users/user-form.service'

export default defineEventHandler(async (event): Promise<AdminUserUpsertResponse> => {
  const dto = await readBody<AdminCreateUserDto>(event)
  const payload = normalizeAdminCreateUserPayload(dto)
  const sessionUser = event.context.user

  return createAdminUser(payload, sessionUser?.id ?? null)
})
