import type { SaleOrderStatus } from '#shared/enums/sale-orders'

export type SaleOrderTypeFilter = 'Delivery' | 'SelfPickup'
export type SaleOrderProductSearchType = 'name' | 'sku'
export type SaleOrderClientSearchType = 'full-name' | 'phone'
export type SaleOrdersTableSortField = 'createdAt' | 'saleTotalCost'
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

export interface SaleOrdersTableSearchDto<TType extends string> {
  type: TType
  query: string
}

export interface SaleOrdersTableFetchDto {
  page: number
  pageSize: number
  sorting: SaleOrdersTableSortingItemDto[]
  productSearch?: SaleOrdersTableSearchDto<SaleOrderProductSearchType> | null
  clientSearch?: SaleOrdersTableSearchDto<SaleOrderClientSearchType> | null
  filters: {
    startDate: string | null
    endDate: string | null
    status: SaleOrderStatus | null
    type: SaleOrderTypeFilter | null
    categoryUUID: string | null
    subcategoryUUID: string | null
    rentPointUUID: string | null
  }
}
