export type SearchMode = 'rent' | 'sale'

export interface SearchQueryDto {
  query: string
  page?: number
  mode: SearchMode
}
