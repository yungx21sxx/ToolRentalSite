export interface SalePageHighlight {
  label: string
  mobileLabel?: string
  icon: string
  description: string
}

export const saleHeroHighlights: SalePageHighlight[] = [
  {
    label: 'В наличии',
    icon: 'i-lucide-package-check',
    description: 'Цена и остаток указаны в карточке товара.'
  },
  {
    label: 'Самовывоз в день заказа',
    mobileLabel: 'Самовывоз',
    icon: 'i-lucide-map-pinned',
    description: 'Заберите заказ в часы работы точки: ежедневно с 9:00 до 18:00.'
  },
  {
    label: 'Доставка 0 ₽ до 5 км',
    mobileLabel: 'Доставка 0 ₽',
    icon: 'i-lucide-truck',
    description: 'Бесплатная доставка действует в радиусе 5 км от пунктов выдачи.'
  },
  {
    label: 'Подбор под задачу',
    mobileLabel: 'Подбор',
    icon: 'i-lucide-wrench',
    description: 'Подскажем, какой инструмент подойдёт под вашу работу.'
  }
]

export const saleAdvantages: SalePageHighlight[] = [
  {
    label: 'Товар на точке',
    icon: 'i-lucide-store',
    description: 'Инструмент лежит на точке выдачи, цену и остаток видно до заказа.'
  },
  {
    label: 'Доставка 0 ₽',
    icon: 'i-lucide-truck',
    description: 'Бесплатная доставка в радиусе 5 км от пунктов выдачи.'
  },
  {
    label: 'Выдача без залога',
    icon: 'i-lucide-badge-check',
    description: 'Покупка оформляется без залога.'
  },
  {
    label: 'Помощь с подбором',
    icon: 'i-lucide-wrench',
    description: 'Подскажем инструмент под конкретную задачу.'
  }
]
