export type SearchType = 'SKU' | 'name'

export interface ProductSearchDto {
  categoryUUID: string
  subcategoryUUID: string
  searchType: SearchType
  query: string
}
