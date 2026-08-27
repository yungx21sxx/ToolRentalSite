export interface AdminCreateCategoryDto {
  name: string
}

export interface AdminCategoryResponse {
  id: string
  name: string
  slug: string
  productCount: number
}

export interface AdminDeleteCategoryResponse {
  id: string
}
