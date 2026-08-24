export interface MainPageHighlight {
  label: string
  mobileLabel?: string
  icon: string
  description: string
}

export const mainPageHighlights: MainPageHighlight[] = [
  {
    label: 'Бесплатная доставка',
    mobileLabel: 'Доставка 0₽',
    icon: 'i-lucide-truck',
    description: 'Бесплатная доставка действует в радиусе 15 км от пунктов выдачи.'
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
