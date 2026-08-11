import type {
  AdminCreateProductDto,
  AdminEditProductDto,
  AdminProductFormResponse,
  AdminProductUpsertResponse
} from '#shared/types/admin/product-crud'

import { apiFetch } from '~/common/api/client'

export function fetchAdminProductForm(productId?: string) {
  return apiFetch<AdminProductFormResponse>('/api/admin/product/form', {
    query: productId ? { id: productId } : undefined
  })
}

export function createAdminProductRequest(dto: AdminCreateProductDto) {
  return apiFetch<AdminProductUpsertResponse>('/api/admin/product/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Товар создан.'
  })
}

export function updateAdminProductRequest(dto: AdminEditProductDto) {
  return apiFetch<AdminProductUpsertResponse>('/api/admin/product/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Изменения сохранены.'
  })
}

export function deleteAdminProductRequest(productId: string) {
  return apiFetch<AdminProductUpsertResponse>(`/api/admin/product/${productId}`, {
    method: 'DELETE',
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Товар удален.'
  })
}
