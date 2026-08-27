export interface AdminCreateSubCategoryDto {
  name: string
  categoryId: string
}

export interface AdminEditSubCategoryDto {
  id: string
  name: string
  categoryId: string
}

export interface AdminSubCategoryResponse {
  id: string
  name: string
  slug: string
  categoryId: string
  productCount: number
}

export interface AdminDeleteSubCategoryResponse {
  id: string
}
