import { useCategoriesStore } from '~/common/stores/categories'

export default defineNuxtPlugin(async () => {
  await useCategoriesStore().load()
})
