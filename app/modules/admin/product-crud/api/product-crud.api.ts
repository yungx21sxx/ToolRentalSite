import type {
  AdminCategoryResponse,
  AdminCreateCategoryDto,
  AdminDeleteCategoryResponse,
  AdminEditCategoryDto
} from '#shared/types/admin/category-crud'
import type {
  AdminCreateProductDto,
  AdminEditProductDto,
  AdminProductFormResponse,
  AdminProductUpsertResponse
} from '#shared/types/admin/product-crud'
import type {
  AdminCreateSubCategoryDto,
  AdminDeleteSubCategoryResponse,
  AdminEditSubCategoryDto,
  AdminSubCategoryResponse
} from '#shared/types/admin/subcategory-crud'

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

export function createAdminCategoryRequest(dto: AdminCreateCategoryDto) {
  return apiFetch<AdminCategoryResponse>('/api/admin/categories/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Категория создана.'
  })
}

export function updateAdminCategoryRequest(dto: AdminEditCategoryDto) {
  return apiFetch<AdminCategoryResponse>('/api/admin/categories/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Категория обновлена.'
  })
}

export function deleteAdminCategoryRequest(categoryId: string) {
  return apiFetch<AdminDeleteCategoryResponse>(`/api/admin/categories/${categoryId}`, {
    method: 'DELETE',
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Категория удалена.'
  })
}

export function createAdminSubCategoryRequest(dto: AdminCreateSubCategoryDto) {
  return apiFetch<AdminSubCategoryResponse>('/api/admin/subcategories/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Подкатегория создана.'
  })
}

export function updateAdminSubCategoryRequest(dto: AdminEditSubCategoryDto) {
  return apiFetch<AdminSubCategoryResponse>('/api/admin/subcategories/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Подкатегория обновлена.'
  })
}

export function deleteAdminSubCategoryRequest(subCategoryId: string) {
  return apiFetch<AdminDeleteSubCategoryResponse>(`/api/admin/subcategories/${subCategoryId}`, {
    method: 'DELETE',
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Подкатегория удалена.'
  })
}
