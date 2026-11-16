import { SITE_URL } from '#shared/config/seo'

export interface ShopFaqItem {
  question: string
  answer: string
  link?: {
    label: string
    to: string
  }
}

export const shopFaqItems: ShopFaqItem[] = [
  {
    question: 'Где забрать купленный инструмент?',
    answer: 'Самовывоз: станица Новотитаровская, Широкая 23/1А и посёлок Южный, Северная 16Д. Ежедневно с 9:00 до 18:00. По Краснодару заказ можно привезти, бесплатно — в радиусе 5 км от точки выдачи.'
  },
  {
    question: 'Сколько стоит доставка?',
    answer: 'Бесплатная доставка действует в радиусе 5 км от пунктов выдачи. Если адрес дальше, стоимость и время согласуем при оформлении заказа.'
  },
  {
    question: 'Как оплатить заказ?',
    answer: 'Заказ оформляется на сайте. Оплату согласуем, когда подтверждаем самовывоз или доставку. Покупка проходит без залога.'
  },
  {
    question: 'Есть ли гарантия на инструмент?',
    answer: 'Условия гарантии зависят от конкретной позиции. Перед покупкой их можно уточнить по телефону +7 (989) 200-51-53.'
  },
  {
    question: 'Что делать, если инструмент нужен на один день?',
    answer: 'Если позиция нужна на один день, её можно взять в прокат.',
    link: {
      label: 'Перейти к аренде',
      to: '/'
    }
  }
]

export function shopFaqAnswerText(item: ShopFaqItem) {
  if (!item.link) {
    return item.answer
  }

  const href = item.link.to === '/' ? `${SITE_URL}/` : `${SITE_URL}${item.link.to}`

  return `${item.answer} ${item.link.label}: ${href}`
}
