import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { useSiteStore } from '~/common/stores/site'

export function useLkCabinet() {
  const { mode } = storeToRefs(useSiteStore())
  const isSale = computed(() => mode.value === 'sale')

  useSeoMeta({
    title: () => isSale.value ? 'Мои покупки' : 'Мои аренды',
    description: () => isSale.value
      ? 'Личный кабинет DuckПрокат. Отслеживайте покупки.'
      : 'Личный кабинет DuckПрокат. Отслеживайте аренды.',
    ogTitle: () => isSale.value ? 'Мои покупки' : 'Мои аренды',
    ogDescription: () => isSale.value
      ? 'Личный кабинет DuckПрокат. Отслеживайте покупки.'
      : 'Личный кабинет DuckПрокат. Отслеживайте аренды.'
  })

  const breadcrumbItems = computed(() => {
    if (isSale.value) {
      return [
        {
          label: 'Главная',
          to: '/',
          icon: 'i-lucide-house'
        },
        {
          label: 'Магазин',
          to: '/shop'
        },
        {
          label: 'Личный кабинет',
          to: '/shop/lk'
        }
      ]
    }

    return [
      {
        label: 'Главная',
        to: '/',
        icon: 'i-lucide-house'
      },
      {
        label: 'Личный кабинет',
        to: '/lk'
      }
    ]
  })

  return {
    isSale,
    breadcrumbItems
  }
}
