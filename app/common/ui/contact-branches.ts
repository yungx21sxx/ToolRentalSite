export interface ContactBranchDetail {
  label: string
  value: string
  href?: string
  icon: string
}

export interface ContactBranch {
  title: string
  location: string
  routeHref: string
  details: ContactBranchDetail[]
}

export const contactBranches: ContactBranch[] = [
  {
    title: 'Филиал 1',
    location: 'Станица Новотитаровская, Широкая улица, 23/1А',
    routeHref: 'https://yandex.ru/maps/-/CTwwySNA',
    details: [
      {
        label: 'Телефон',
        value: '+7 (989) 200-51-53',
        href: 'tel:+79892005153',
        icon: 'i-lucide-phone'
      },
      {
        label: 'Режим работы',
        value: 'Ежедневно с 9:00 до 18:00',
        icon: 'i-lucide-clock-3'
      }
    ]
  },
  {
    title: 'Филиал 2',
    location: 'Посёлок Южный, Северная улица, 16Д',
    routeHref: 'https://yandex.ru/maps/-/CTwwy-pH',
    details: [
      {
        label: 'Телефон',
        value: '+7 (918) 999-86-72',
        href: 'tel:+79189998672',
        icon: 'i-lucide-phone'
      },
      {
        label: 'Режим работы',
        value: 'Ежедневно с 9:00 до 18:00',
        icon: 'i-lucide-clock-3'
      }
    ]
  }
]
