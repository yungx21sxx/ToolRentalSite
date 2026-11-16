import type {
  AdminCreateSaleOrderDto,
  AdminEditSaleOrderDto,
  AdminSaleOrderFormResponse,
  AdminSaleOrderUpsertResponse,
  AdminSalePointStockRequest,
  AdminSalePointStockResponse
} from '#shared/types/admin/sale-order-crud'

import { apiFetch } from '~/common/api/client'

export function fetchAdminSaleOrderForm(saleOrderId?: string) {
  return apiFetch<AdminSaleOrderFormResponse>('/api/admin/sale-orders/form', {
    query: saleOrderId ? { id: saleOrderId } : undefined
  })
}

export function createAdminSaleOrderRequest(dto: AdminCreateSaleOrderDto) {
  return apiFetch<AdminSaleOrderUpsertResponse>('/api/admin/sale-orders/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Продажа создана.'
  })
}

export function fetchSalePointStock(dto: AdminSalePointStockRequest) {
  return apiFetch<AdminSalePointStockResponse>('/api/admin/sale-orders/point-stock', {
    method: 'POST',
    body: dto
  })
}

export function updateAdminSaleOrderRequest(dto: AdminEditSaleOrderDto) {
  return apiFetch<AdminSaleOrderUpsertResponse>('/api/admin/sale-orders/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Продажа сохранена.'
  })
}
