import { isModeRedirectException, useSiteStore } from '~/common/stores/site'

function modeFromPath(path: string) {
  return path.includes('/shop') ? 'sale' : 'rent'
}

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const siteStore = useSiteStore()

  function apply(path: string) {
    if (isModeRedirectException(path)) {
      return
    }

    siteStore.mode = modeFromPath(path)
  }

  apply(router.currentRoute.value.path)

  router.afterEach((to) => {
    apply(to.path)
  })
})
