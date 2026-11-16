import type { AdminProductFormState } from '../types/form'

const storagePrefix = 'admin-product-form'

export function productFormDraftKey(mode: 'create' | 'edit', productId?: string) {
  if (mode === 'edit' && productId) {
    return `${storagePrefix}:${productId}`
  }

  return `${storagePrefix}:create`
}

function isDraft(value: unknown): value is AdminProductFormState {
  if (!value || typeof value !== 'object') {
    return false
  }

  const draft = value as Partial<AdminProductFormState>

  return typeof draft.name === 'string' && Array.isArray(draft.rentalPoints) && Array.isArray(draft.photos)
}

export function readProductFormDraft(key: string) {
  if (!import.meta.client) {
    return null
  }

  try {
    const raw = localStorage.getItem(key)

    if (!raw) {
      return null
    }

    const parsed: unknown = JSON.parse(raw)

    return isDraft(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function writeProductFormDraft(key: string, state: AdminProductFormState) {
  if (!import.meta.client) {
    return
  }

  localStorage.setItem(key, JSON.stringify(state))
}

export function clearProductFormDraft(key: string) {
  if (!import.meta.client) {
    return
  }

  localStorage.removeItem(key)
}
