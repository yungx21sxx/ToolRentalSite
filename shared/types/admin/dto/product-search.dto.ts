export type SearchType = 'SKU' | 'name'

export interface ProductSearchDto {
  searchType: SearchType
  query: string
  rentalPointId?: string | null
  forSale?: boolean
}
