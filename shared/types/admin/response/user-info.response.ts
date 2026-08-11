import type { BookingStatus } from '#shared/enums/bookings'
import type {
  AdminUserClientType,
  AdminUserSource
} from '#shared/types/admin/user-crud'
import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export interface AdminUserInfoBookingItemResponse {
  productId: string
  productName: string
  quantity: number
}

export interface AdminUserInfoBookingResponse {
  id: string
  createdAt: string
  startDate: string
  endDate: string
  closeDate: string | null
  status: BookingStatus
  totalCost: number
  deposit: number
  pickupPointId: string
  pickupPointLabel: string
  comment: string | null
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  items: AdminUserInfoBookingItemResponse[]
}

export interface AdminUserInfoValue {
  id: string
  createdAt: string
  fullName: string
  role: UserRoles
  temporary: boolean
  emailVerified: boolean
  source: AdminUserSource
  name: string
  surname: string | null
  patronymic: string | null
  email: string | null
  phone: string
  address: string | null
  comment: string | null
  clientType: AdminUserClientType
  saleAmount: number
  birthday: string | null
  passportSeries: string | null
  passportNumber: string | null
  passportIssuedBy: string | null
  passportDepartmentCode: string | null
  passportIssuedAt: string | null
  birthPlace: string | null
  bookings: AdminUserInfoBookingResponse[]
}

export interface AdminUserInfoResponse {
  user: AdminUserInfoValue
}
