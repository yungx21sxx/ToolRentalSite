import type { CatalogProductResponseItem } from './catalog.response'

export interface FavoritesResponse {
  items: CatalogProductResponseItem[]
  missingProductIds: string[]
}
