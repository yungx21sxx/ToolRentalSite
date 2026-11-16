export interface AdminNavigationChild {
  label: string
  to: string
  icon: string
}

export interface AdminNavigationItem {
  label: string
  description: string
  to: string
  icon: string
  group: string
  children?: AdminNavigationChild[]
}

export const adminNavigationGroupOrder = [
  'Товары',
  'Аренда',
  'Клиенты',
  'Учёт',
  'Настройки'
] as const

export const adminNavigationItems: AdminNavigationItem[] = [
  {
    label: 'Создать товар',
    description: 'Добавление новой карточки товара в каталог проката.',
    to: '/admin/product/create',
    icon: 'i-lucide-package-plus',
    group: 'Товары'
  },
  {
    label: 'Инвентарь',
    description: 'Управление товарами в каталоге проката.',
    to: '/admin/products',
    icon: 'i-lucide-package',
    group: 'Товары'
  },
  {
    label: 'Расходы',
    description: 'Управление расходами.',
    to: '/admin/expenses',
    icon: 'i-lucide-credit-card',
    group: 'Учёт'
  },
  {
    label: 'Статистика',
    description: 'Просмотр статистики по арендам.',
    to: '/admin/statistics',
    icon: 'i-lucide-chart-bar',
    group: 'Учёт'
  },
  {
    label: 'Журнал',
    description: 'Действия администраторов и сотрудников.',
    to: '/admin/activity',
    icon: 'i-lucide-scroll-text',
    group: 'Учёт'
  },
  {
    label: 'Пользователи',
    description: 'Управление пользователями.',
    to: '/admin/users',
    icon: 'i-lucide-user',
    group: 'Клиенты'
  },
  {
    label: 'Бронирования',
    description: 'Управление бронированиями.',
    to: '/admin/bookings',
    icon: 'i-lucide-calendar-check',
    group: 'Аренда'
  },
  {
    label: 'График',
    description: 'Занятость сотрудников по пунктам проката.',
    to: '/admin/schedule',
    icon: 'i-lucide-calendar-days',
    group: 'Аренда'
  },
  {
    label: 'Продажи',
    description: 'Товары, выставленные на продажу, и заказы магазина.',
    to: '/admin/sales/products',
    icon: 'i-lucide-shopping-bag',
    group: 'Товары',
    children: [
      {
        label: 'Товары',
        to: '/admin/sales/products',
        icon: 'i-lucide-package'
      },
      {
        label: 'Продажи',
        to: '/admin/sales/orders',
        icon: 'i-lucide-receipt'
      }
    ]
  },
  {
    label: 'Настройки',
    description: 'Параметры каталога и другие разделы, которые настраиваются отдельно.',
    to: '/admin/settings',
    icon: 'i-lucide-settings',
    group: 'Настройки'
  }
]

export interface AdminSettingsItem {
  label: string
  description: string
  to: string
  icon: string
}

export const adminSettingsItems: AdminSettingsItem[] = [
  {
    label: 'Категории',
    description: 'Категории и подкатегории каталога: создание, переименование, перенос и удаление.',
    to: '/admin/settings/categories',
    icon: 'i-lucide-folder-cog'
  }
]
