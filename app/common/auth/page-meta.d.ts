import type { SCOPES } from '#shared/auth/scopes'

declare module '#app' {
  interface PageMeta {
    requiredScopes?: SCOPES[]
  }
}

declare module 'vue-router' {
  interface RouteMeta {
    requiredScopes?: SCOPES[]
  }
}

export {}
