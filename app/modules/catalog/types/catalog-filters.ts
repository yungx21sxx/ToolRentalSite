import type { CatalogQueryDto } from '#shared/types/client/dto/catalog-query.dto'

export interface CatalogFilters extends Omit<CatalogQueryDto, 'page'> {
  category: string | null
  subcategory: string | null
}
