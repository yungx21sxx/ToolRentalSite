import type { SCOPES } from '#shared/auth/scopes'

export interface AuthUserResponse {
  id: string
  name: string
  surname: string | null
  patronymic: string | null
  email: string | null
  phone: string
  role: SCOPES
}

export interface ProfileEmailVerification {
  email: string
  token: string
}

export interface ProfileUpdateResponse {
  user: AuthUserResponse
  emailVerification: ProfileEmailVerification | null
}
