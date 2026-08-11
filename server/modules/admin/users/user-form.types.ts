import type { AdminUserClientType, AdminUserSource } from '#shared/types/admin/user-crud'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export interface NormalizedAdminUserPayload {
  role: UserRoles
  name: string
  surname: string | null
  patronymic: string | null
  source: AdminUserSource
  email: string | null
  phone: string
  address: string | null
  comment: string | null
  clientType: AdminUserClientType
  birthday: Date | null
  passportSeries: string | null
  passportNumber: string | null
  passportIssuedBy: string | null
  passportDepartmentCode: string | null
  passportIssuedAt: Date | null
  birthPlace: string | null
}

export interface NormalizedAdminEditUserPayload extends NormalizedAdminUserPayload {
  id: string
  emailVerified?: boolean | null
  saleAmount?: number | null
}
