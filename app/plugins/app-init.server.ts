import { useSiteStore } from '~/common/stores/site'

export default defineNuxtPlugin(async () => {
  await useSiteStore().load()
})
