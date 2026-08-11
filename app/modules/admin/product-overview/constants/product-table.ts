export const ADMIN_PRODUCTS_TABLE_KEY = 'admin-products-table'
export const DEFAULT_PAGE = 1
export const DEFAULT_PAGE_SIZE = 20
export const SEARCH_DEBOUNCE_MS = 300

export const adminProductsTableColumns = [
  {
    accessorKey: 'name',
    header: 'Товар'
  },
  {
    accessorKey: 'categoryName',
    header: 'Категория'
  },
  {
    accessorKey: 'rentalPointLabels',
    header: 'Пункты проката'
  },
  {
    accessorKey: 'dailyPrice',
    header: 'Цена'
  },
  {
    accessorKey: 'availableQuantity',
    header: 'Остаток'
  },
  {
    accessorKey: 'bookingsCount',
    header: 'Брони'
  },
  {
    accessorKey: 'profit',
    header: 'Прибыль'
  },
  {
    accessorKey: 'actions',
    header: ''
  }
] as const

export const adminProductsSortOptions = [
  { label: 'Сначала новые', value: 'default' },
  { label: 'Название А-Я', value: 'alphabet-asc' },
  { label: 'Название Я-А', value: 'alphabet-desc' },
  { label: 'Цена по возрастанию', value: 'price-asc' },
  { label: 'Цена по убыванию', value: 'price-desc' },
  { label: 'Брони по возрастанию', value: 'bookings-asc' },
  { label: 'Брони по убыванию', value: 'bookings-desc' },
  { label: 'Прибыль по возрастанию', value: 'profit-asc' },
  { label: 'Прибыль по убыванию', value: 'profit-desc' }
]

export const pageSizeOptions = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]
