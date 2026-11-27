import type { DeliverySettings } from '#shared/types/delivery-settings'

export interface MainPageHighlight {
  label: string
  mobileLabel?: string
  icon: string
  description: string
}

export function buildMainPageHighlights(delivery: DeliverySettings): MainPageHighlight[] {
  const freeKm = delivery.freeDistanceKm
  const pricePerKm = delivery.pricePerKm
  const maxKm = delivery.maxDistanceKm

  return [
    {
      label: `Бесплатная доставка (до ${freeKm}км)`,
      mobileLabel: `Доставка 0₽ (до ${freeKm}км)`,
      icon: 'i-lucide-truck',
      description: `Бесплатно до ${freeKm} км от пункта выдачи, дальше — ${pricePerKm} ₽/км. Максимальная дистанция доставки — ${maxKm} км.`
    },
    {
      label: 'Скидки постоянным клиентам',
      mobileLabel: 'Скидки своим',
      icon: 'i-lucide-percent',
      description: 'Для постоянных клиентов действуют персональные скидки и более выгодные условия аренды.'
    },
    {
      label: 'Всегда исправная техника',
      mobileLabel: 'Исправная техника',
      icon: 'i-lucide-settings-2',
      description: 'Вся техника проходит регулярное обслуживание и проверку перед каждой выдачей.'
    },
    {
      label: 'Бесплатная замена инструмента',
      mobileLabel: 'Бесплатная замена',
      icon: 'i-lucide-refresh-cw',
      description: 'Бесплатная замена инструмента действует при поломке или технической неисправности.'
    }
  ]
}
