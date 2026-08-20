import { useCategoriesStore } from '~/common/stores/categories'
import { useRentalPointStore } from '~/common/stores/rental-point'

export default defineNuxtPlugin(async () => {
  await useCategoriesStore().load()
  await useRentalPointStore().loadRentalPoints()
})
