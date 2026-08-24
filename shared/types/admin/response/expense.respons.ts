export interface AdminExpenseCategoryOption {
  id: string
  name: string
}

export interface AdminExpenseRentalPointOption {
  value: string
  label: string
  address: string
}

export interface AdminExpenseFormResponse {
  categories: AdminExpenseCategoryOption[]
  rentalPoints: AdminExpenseRentalPointOption[]
}

export interface AdminExpenseUpsertResponse {
  id: string
  category: {
    id: string
    name: string
    isNew: boolean
  }
}

export interface AdminExpenseTableRowResponse {
  id: string
  title: string
  amount: number
  expenseDate: string
  categoryId: string
  categoryName: string
  rentalPointLabel: string | null
  comment: string | null
  createdAt: string
  createdByName: string | null
}

export interface AdminExpenseTableSummaryResponse {
  totalAmount: number
  totalItems: number
}

export interface AdminExpenseTableResponse {
  items: AdminExpenseTableRowResponse[]
  filters: {
    categories: AdminExpenseCategoryOption[]
  }
  summary: AdminExpenseTableSummaryResponse
}
