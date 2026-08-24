export interface NormalizedAdminExpensePayload {
  title: string
  amount: number
  categoryId: string | null
  newCategoryName: string | null
  expenseDate: Date
  rentalPointId: string | null
  comment: string | null
}

export interface NormalizedExpensesTableFetchDto {
  filters: {
    categoryId: string | null
    startDate: Date | null
    endDate: Date | null
  }
}
