export const SaleOrderStatus = {
  SiteRequest: 'SiteRequest',
  Sold: 'Sold'
} as const

export type SaleOrderStatus = (typeof SaleOrderStatus)[keyof typeof SaleOrderStatus]
