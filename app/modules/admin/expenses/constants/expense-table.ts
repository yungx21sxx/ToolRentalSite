export const ADMIN_EXPENSES_TABLE_KEY = 'admin-expenses-table'

export const adminExpensesTableColumns = [
  {
    accessorKey: 'expenseDate',
    header: 'Дата'
  },
  {
    accessorKey: 'title',
    header: 'Расход'
  },
  {
    accessorKey: 'categoryName',
    header: 'Группа'
  },
  {
    accessorKey: 'rentalPointLabel',
    header: 'Пункт'
  },
  {
    accessorKey: 'amount',
    header: 'Сумма'
  },
  {
    accessorKey: 'createdByName',
    header: 'Создал'
  },
  {
    accessorKey: 'comment',
    header: 'Комментарий'
  },
  {
    accessorKey: 'actions',
    header: ''
  }
] as const
