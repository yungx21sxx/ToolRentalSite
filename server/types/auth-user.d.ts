import type { UserRoles } from '#shared/types/client/response/auth-user.response'

declare global {
  interface SessionUser {
    id: string
    name: string
    surname: string | null
    patronymic: string | null
    email: string | null
    phone: string
    role: UserRoles
  }
}

declare module 'h3' {
  interface H3EventContext {
    user?: SessionUser | null
  }
}

export { }
