import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export type AdminUserSource = 'Submit' | 'Manual'
export type AdminUserClientType = 'Individual' | 'Legal'

export interface AdminUserFormValue {
  id: string
  role: UserRoles
  name: string
  surname: string | null
  patronymic: string | null
  emailVerified: boolean
  source: AdminUserSource
  email: string | null
  phone: string
  address: string | null
  comment: string | null
  clientType: AdminUserClientType
  saleAmount: number
  birthday: string | null
  passportSeries: string | null
  passportNumber: string | null
  passportIssuedBy: string | null
  passportDepartmentCode: string | null
  passportIssuedAt: string | null
  birthPlace: string | null
}

export interface AdminCreateUserDto {
  role?: UserRoles | null
  name: string
  surname?: string | null
  patronymic?: string | null
  emailVerified?: boolean | null
  source?: AdminUserSource | null
  email?: string | null
  phone: string
  address?: string | null
  comment?: string | null
  clientType?: AdminUserClientType | null
  saleAmount?: number | null
  birthday?: string | null
  passportSeries?: string | null
  passportNumber?: string | null
  passportIssuedBy?: string | null
  passportDepartmentCode?: string | null
  passportIssuedAt?: string | null
  birthPlace?: string | null
}

export interface AdminEditUserDto extends AdminCreateUserDto {
  id: string
}

export interface AdminUserFormResponse {
  user: AdminUserFormValue | null
}

export interface AdminUserUpsertResponse {
  id: string
  name?: string
  surname?: string | null
  patronymic?: string | null
  phone?: string
  email?: string | null
  linkedExisting?: boolean
}

export interface AdminCreatedUser {
  id: string
  name: string
  surname: string | null
  patronymic: string | null
  fullName: string
  phone: string
  email: string | null
}
