import type { SaleOrderStatus } from '#shared/enums/sale-orders'

export interface ProductAdminChannelStats {
  count: number
  quantity: number
  openCount: number
  doneCount: number
  revenue: number
}

export interface ProductAdminSaleOrderRow {
  id: string
  createdAt: string
  customerName: string
  phone: string
  pickupLabel: string
  status: SaleOrderStatus
  quantity: number
  amount: number
}

export interface ProductAdminSummaryResponse {
  rent: ProductAdminChannelStats
  sale: ProductAdminChannelStats
  saleOrders: ProductAdminSaleOrderRow[]
}
