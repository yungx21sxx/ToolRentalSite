import { useAuth } from '~/common/auth/useAuth'

export default defineNuxtPlugin(async () => {
  const auth = useAuth()
  await auth.refreshAuthUser()
})
