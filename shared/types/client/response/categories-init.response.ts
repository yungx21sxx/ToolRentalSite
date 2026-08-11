export interface CatalogInitSubCategoryResponse {
  id: string
  name: string
  slug: string
  productCount: number
}

export interface CatalogInitCategoryResponse {
  id: string
  name: string
  slug: string
  productCount: number
  subCategories: CatalogInitSubCategoryResponse[]
}

export type CategoriesInitResponse = CatalogInitCategoryResponse[]
