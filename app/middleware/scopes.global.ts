import { useAuth } from '~/common/auth/useAuth'

export default defineNuxtRouteMiddleware(async (to) => {
  const requiredScopes = to.meta.requiredScopes

  if (!requiredScopes?.length) {
    return
  }

  const auth = useAuth()
  const currentUser = auth.user ?? (await auth.initializeAuthUser())

  if (!currentUser) {
    return navigateTo({ name: 'index' })
  }

  if (auth.hasRequiredScopes(requiredScopes)) {
    return
  }

  return navigateTo({ name: 'index' })
})
