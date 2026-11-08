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
  children?: AdminNavigationChild[]
}

export const adminNavigationItems: AdminNavigationItem[] = [
  {
    label: 'Создать товар',
    description: 'Добавление новой карточки товара в каталог проката.',
    to: '/admin/product/create',
    icon: 'i-lucide-package-plus'
  },
  {
    label: 'Инвентарь',
    description: 'Управление товарами в каталоге проката.',
    to: '/admin/products',
    icon: 'i-lucide-package'
  },
  {
    label: 'Расходы',
    description: 'Управление расходами.',
    to: '/admin/expenses',
    icon: 'i-lucide-credit-card'
  },
  {
    label: 'Статистика',
    description: 'Просмотр статистики по арендам.',
    to: '/admin/statistics',
    icon: 'i-lucide-chart-bar'
  },
  {
    label: 'Пользователи',
    description: 'Управление пользователями.',
    to: '/admin/users',
    icon: 'i-lucide-user'
  },
  {
    label: 'Бронирования',
    description: 'Управление бронированиями.',
    to: '/admin/bookings',
    icon: 'i-lucide-credit-card'
  },
  {
    label: 'График',
    description: 'Занятость сотрудников по пунктам проката.',
    to: '/admin/schedule',
    icon: 'i-lucide-calendar-days'
  },
  {
    label: 'Продажи',
    description: 'Товары, выставленные на продажу, и заказы магазина.',
    to: '/admin/sales/products',
    icon: 'i-lucide-shopping-bag',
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
  }
]
