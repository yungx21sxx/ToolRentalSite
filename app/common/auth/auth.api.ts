import type { LoginDTO, RegistrationDTO, VerifyAuthDTO } from '#shared/types/client/dto/auth.dto'
import type { AuthUserResponse } from '#shared/types/client/response/auth-user.response'
import { apiFetch } from '~/common/api/client'

export type AuthTypes = 'REGISTRATION' | 'LOGIN'

export class AuthAPI {
  static async verifyAuth(authType: AuthTypes, dto: VerifyAuthDTO): Promise<AuthUserResponse> {
    const url = authType === 'LOGIN' ? '/api/auth/verify/login' : '/api/auth/verify/register'
    return apiFetch(url, {
      method: 'POST',
      body: dto,
      alerts: true,
      successMessege: 'Вы успешно вошли в свой аккаунт'
    })
  }

  static async login(dto: LoginDTO) {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: dto
    })
  }

  static async registration(dto: RegistrationDTO) {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: dto
    })
  }

  static async logout() {
    return apiFetch('/api/auth/logout')
  }

  static async fetchProfile(): Promise<AuthUserResponse> {
    return apiFetch('/api/auth/profile')
  }
}
