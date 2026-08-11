export interface AdminUserSearchItemResponse {
  uuid: string
  name: string
  surname: string | null
  patronymic: string | null
  fullName: string
  phone: string
  email: string | null
}

export interface AdminUserSearchResponse {
  items: AdminUserSearchItemResponse[]
}
