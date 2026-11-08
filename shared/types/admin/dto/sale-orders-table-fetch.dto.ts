import type { SaleOrderStatus } from '#shared/enums/sale-orders'

export type SaleOrdersTableSortField = 'createdAt'
export type SaleOrdersTableSortDirection = 'asc' | 'desc'

export interface SaleOrdersTableSortingItemDto {
  field: SaleOrdersTableSortField
  direction: SaleOrdersTableSortDirection
}

export const DEFAULT_SALE_ORDERS_TABLE_SORTING: SaleOrdersTableSortingItemDto[] = [
  {
    field: 'createdAt',
    direction: 'desc'
  }
]

export interface SaleOrdersTableFetchDto {
  page: number
  pageSize: number
  sorting: SaleOrdersTableSortingItemDto[]
  filters: {
    status: SaleOrderStatus | null
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
  }
}
