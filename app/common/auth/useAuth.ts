import type { AuthUserResponse, UserRoles } from '#shared/types/client/response/auth-user.response'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { hasRequiredScopes as checkRequiredScopes, SCOPES } from '#shared/auth/scopes'
import { AuthAPI } from '~/common/auth/auth.api'

export const useAuth = defineStore('auth', () => {
  const user = ref<AuthUserResponse | null>(null)
  const isLoading = ref(false)
  const isInitialized = ref(false)
  const authModalOpen = ref(false)
  let refreshPromise: Promise<AuthUserResponse | null> | null = null

  const isAuth = computed(() => Boolean(user.value))
  const role = computed<UserRoles | null>(() => user.value?.role ?? null)
  const isAdmin = computed(() => role.value === SCOPES.ADMIN)

  const hasRequiredScopes = (requiredScopes: SCOPES[]) => {
    return checkRequiredScopes(requiredScopes, user.value)
  }

  const setAuthUser = (nextUser: AuthUserResponse | null) => {
    user.value = nextUser
    isInitialized.value = true
  }

  const logout = async () => {
    try {
      await AuthAPI.logout()
    } finally {
      setAuthUser(null)
    }
  }

  const refreshAuthUser = async () => {
    if (refreshPromise) {
      return refreshPromise
    }

    refreshPromise = (async () => {
      isLoading.value = true

      try {
        const nextUser = await AuthAPI.fetchProfile()
        setAuthUser(nextUser)

        return nextUser
      } catch {
        setAuthUser(null)

        return null
      } finally {
        isLoading.value = false
        refreshPromise = null
      }
    })()

    return refreshPromise
  }

  const initializeAuthUser = async () => {
    if (isInitialized.value && (import.meta.server || user.value)) {
      return user.value
    }

    return refreshAuthUser()
  }

  const closeAuthModal = () => authModalOpen.value = false
  const openAuthModal = () => authModalOpen.value = true

  return {
    user,
    isLoading,
    isInitialized,
    role,
    isAuth,
    isAdmin,
    hasRequiredScopes,
    setAuthUser,
    initializeAuthUser,
    logout,
    refreshAuthUser,
    authModalOpen,
    closeAuthModal,
    openAuthModal
  }
})
