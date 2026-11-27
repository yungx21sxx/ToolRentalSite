import { useAuth } from '~/common/auth/useAuth'

function isAdminBookingDetailPath(path: string) {
  return /^\/admin\/bookings\/[^/]+$/.test(path)
}

export default defineNuxtRouteMiddleware(async (to) => {
  const requiredScopes = to.meta.requiredScopes

  if (!requiredScopes?.length) {
    return
  }

  const auth = useAuth()
  const currentUser = auth.user ?? (await auth.initializeAuthUser())
  const allowAuthGate = isAdminBookingDetailPath(to.path)

  if (!currentUser) {
    if (allowAuthGate) {
      return
    }

    return navigateTo({ name: 'index' })
  }

  if (auth.hasRequiredScopes(requiredScopes)) {
    return
  }

  if (allowAuthGate) {
    return
  }

  return navigateTo({ name: 'index' })
})
