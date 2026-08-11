import type {
  AdminCreateUserDto,
  AdminEditUserDto,
  AdminUserClientType,
  AdminUserFormResponse,
  AdminUserSource
} from '#shared/types/admin/user-crud'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export interface AdminUserFormState {
  role: UserRoles
  name: string
  surname: string
  patronymic: string
  source: AdminUserSource
  email: string
  phone: string
  address: string
  comment: string
  clientType: AdminUserClientType
  birthday: string
  passportSeries: string
  passportNumber: string
  passportIssuedBy: string
  passportDepartmentCode: string
  passportIssuedAt: string
  birthPlace: string
}

export interface AdminUserFormError {
  name?: keyof AdminUserFormState
  message: string
}

export type AdminUserFormSubmitEvent<T = AdminUserFormState> = SubmitEvent & {
  data: T
}

export type AdminUserFormData = AdminUserFormResponse
export type CreateAdminUserParams = AdminCreateUserDto
export type EditAdminUserParams = AdminEditUserDto
