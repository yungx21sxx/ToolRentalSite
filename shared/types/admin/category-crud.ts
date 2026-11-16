export interface AdminCreateCategoryDto {
  name: string
  slug: string
}

export interface AdminEditCategoryDto {
  id: string
  name: string
  slug: string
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
