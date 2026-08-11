import type { UserTableFetchDTO } from '#shared/types/admin/dto/user-table-fetch.dto'
import type { AdminUserTableResponse } from '#shared/types/admin/response/user-table.response'

import { normalizeUserTableFetchDto } from '#server/modules/admin/users/normalize'
import { getAdminUsersTable } from '#server/modules/admin/users/service'

export default defineEventHandler(async (event): Promise<AdminUserTableResponse> => {
  const dto = await readBody<UserTableFetchDTO>(event)
  const payload = normalizeUserTableFetchDto(dto)

  return getAdminUsersTable(payload)
})
