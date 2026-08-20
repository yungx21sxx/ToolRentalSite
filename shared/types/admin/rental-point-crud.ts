export interface AdminCreateRentalPointDto {
  label: string
  address: string
}

export interface AdminRentalPointResponse {
  id: string
  label: string
  address: string
}

export interface AdminDeleteRentalPointResponse {
  id: string
}
