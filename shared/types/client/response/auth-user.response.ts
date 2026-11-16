export type UserRoles = 'Admin' | 'User' | 'Employee'

export interface AuthUserResponse {
  id: string
  name: string
  surname: string | null
  patronymic: string | null
  email: string | null
  phone: string
  role: UserRoles
}

export interface ProfileEmailVerification {
  email: string
  token: string
}

export interface ProfileUpdateResponse {
  user: AuthUserResponse
  emailVerification: ProfileEmailVerification | null
}
