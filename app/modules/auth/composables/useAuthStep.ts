import type { IAuthStep } from '~/modules/auth/types/auth.types'

export default () => {
  const storageKey = 'auth-step'
  const getDefaultState = (): IAuthStep => ({
    step: 'AUTH-PENDING',
    authType: 'LOGIN',
    email: null
  })

  const authStep = useState<IAuthStep>('auth-step', getDefaultState)

  const updateAuthStep = (auth: IAuthStep) => {
    authStep.value = auth
  }

  const resetAuthStep = () => {
    updateAuthStep(getDefaultState())
  }

  if (import.meta.client) {
    watch(
      authStep,
      () => {
        localStorage.setItem(storageKey, JSON.stringify(authStep.value))
      },
      { deep: true }
    )

    onMounted(() => {
      const authStepCacheJSON = localStorage.getItem(storageKey)
      if (!authStepCacheJSON) {
        return
      }

      try {
        const authStepCache = JSON.parse(authStepCacheJSON) as Partial<IAuthStep> | null
        if (!authStepCache?.step || !authStepCache?.authType) {
          return
        }

        updateAuthStep({
          step: authStepCache.step,
          authType: authStepCache.authType,
          email: authStepCache.email ?? null
        })
      } catch {
        localStorage.removeItem(storageKey)
      }
    })
  }

  return {
    authStep,
    updateAuthStep,
    resetAuthStep
  }
}
