export type SearchType = 'full-name' | 'phone'

export interface UserSearchDto {
  type: SearchType
  query: string
}
