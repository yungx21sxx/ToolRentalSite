export interface AdminExpensePayload {
  title: string
  amount: number
  categoryId: string | null
  newCategoryName: string | null
  expenseDate: string
  rentalPointId: string | null
  comment: string | null
}

export interface AdminCreateExpenseDto extends AdminExpensePayload {}

export interface ExpensesTableFetchDto {
  filters: {
    categoryId: string | null
    startDate: string | null
    endDate: string | null
  }
}
