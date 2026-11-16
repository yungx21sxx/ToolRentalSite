import type { ShopSimilarProductItem } from './shop-product.response'

export interface ShopFavoritesResponse {
  items: ShopSimilarProductItem[]
  missingProductIds: string[]
}
