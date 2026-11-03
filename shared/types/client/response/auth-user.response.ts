export type UserRoles = 'Admin' | 'User' | 'Employee'

export interface AuthUserResponse {
  id: string
  name: string
  surname: string | null
  email: string | null
  phone: string
  role: UserRoles
}
