import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'

export interface AdminSaleOrderItemValue {
  productId: string
  quantity: number
  price: number
}

export interface AdminSaleOrderExtraServiceOption {
  id: string
  name: string
  price: number
  label: string
}

export interface AdminSaleOrderNewExtraServiceValue {
  name: string
  price: number
}

export interface AdminSaleOrderPointStock {
  rentalPointId: string
  label: string
  saleStock: number
}

export interface AdminSaleOrderFormItem {
  productId: string
  productName: string
  productSKU: string
  quantity: number
  salePrice: number
  saleStock: number
  salePoints: AdminSaleOrderPointStock[]
}

export interface AdminSaleOrderFormOrder {
  id: string
  orderType: OrderType
  pickupPointId: string
  deliveryAddress: string
  deliveryCost: number
  status: SaleOrderStatus
  clientId: string
  clientFullName: string
  customerFirstName: string
  customerSurname: string
  customerPatronymic: string
  customerPhone: string
  customerEmail: string
  comment: string
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  extraServiceIds: string[]
  items: AdminSaleOrderFormItem[]
}

export interface AdminCreateSaleOrderDto {
  orderType: OrderType
  pickupPointId: string | null
  deliveryAddress: string | null
  deliveryCost: number
  status: SaleOrderStatus
  clientId: string | null
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  comment: string | null
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  items: AdminSaleOrderItemValue[]
  extraServiceIds: string[]
  newExtraServices: AdminSaleOrderNewExtraServiceValue[]
}

export interface AdminEditSaleOrderDto extends AdminCreateSaleOrderDto {
  id: string
}

export interface AdminSaleOrderRentalPointOption {
  value: string
  label: string
}

export interface AdminSaleOrderFormResponse {
  rentalPoints: AdminSaleOrderRentalPointOption[]
  extraServices: AdminSaleOrderExtraServiceOption[]
  saleOrder: AdminSaleOrderFormOrder | null
}

export interface AdminSaleOrderUpsertResponse {
  id: string
}

export interface AdminSalePointStockRequest {
  pickupPointId: string
  productIds: string[]
}

export interface AdminSalePointStockItem {
  productId: string
  saleStock: number
}

export interface AdminSalePointStockResponse {
  items: AdminSalePointStockItem[]
}
