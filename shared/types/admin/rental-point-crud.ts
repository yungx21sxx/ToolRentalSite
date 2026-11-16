export interface AdminCreateRentalPointDto {
  label: string
  address: string
  lat: number | null
  lng: number | null
}

export interface AdminRentalPointResponse {
  id: string
  label: string
  address: string
  lat: number | null
  lng: number | null
}

export interface AdminDeleteRentalPointResponse {
  id: string
}
