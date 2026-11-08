import type {
  ClientStatus,
  UserSource
} from '#shared/types/admin/dto/user-table-fetch.dto'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export type AdminUserCurrentBookingStatus
  = | 'SiteRequest'
    | 'InProgress'
    | 'Booked'
    | 'Cancelled'
    | 'Closed'
    | 'Overdue'
    | null

export interface AdminUserTableRowResponse {
  id: string
  createdAt: string
  fullName: string
  debtAmount: number
  bookingsCount: number
  revenue: number
  purchasesAmount: number
  phone: string
  currentBookingStatus: AdminUserCurrentBookingStatus
  source: UserSource
  role: UserRoles
  clientStatus: ClientStatus
}

export interface AdminUserTableMetaResponse {
  page: number
  pageSize: number
  total: number
  pageCount: number
}

export interface AdminUserTableResponse {
  items: AdminUserTableRowResponse[]
  meta: AdminUserTableMetaResponse
}
