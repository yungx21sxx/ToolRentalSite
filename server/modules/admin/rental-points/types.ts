import type { AdminCreateRentalPointDto } from '#shared/types/admin/rental-point-crud'

export interface NormalizedAdminCreateRentalPointPayload extends AdminCreateRentalPointDto {
  label: string
  address: string
  lat: number | null
  lng: number | null
}
