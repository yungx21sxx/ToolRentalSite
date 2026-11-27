import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type { AdminSaleOrderPointStock } from '#shared/types/admin/sale-order-crud'
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { DeliveryQuote } from '#shared/types/delivery-quote'

export interface AdminSaleOrderItemState {
  productId: string
  productName: string
  productSKU: string
  quantity: number
  salePrice: number
  saleStock: number
  salePoints: AdminSaleOrderPointStock[]
}

export interface AdminSaleOrderNewExtraServiceState {
  name: string
  price: number
}

export interface AdminSaleOrderFormState {
  orderType: OrderType
  pickupPointId: string
  deliveryAddress: string
  deliveryCost: number
  deliveryQuote: DeliveryQuote | null
  deliveryAddressDraft: string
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
  items: AdminSaleOrderItemState[]
  extraServiceIds: string[]
  newExtraServices: AdminSaleOrderNewExtraServiceState[]
}

export interface AdminSaleOrderFormError {
  name?: string
  message: string
}
