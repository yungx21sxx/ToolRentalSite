import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export interface AdminStaffKpiItem {
  id: string
  label: string
  role: UserRoles
  bookings: number
  revenue: number
  averageCheck: number
  activeBookings: number
  overdueBookings: number
  completedBookings: number
  cancelledBookings: number
  pendingBookings: number
  heldDeposits: number
  closedRate: number | null
  conversionRate: number | null
  averageCloseDays: number | null
  sales: number
  salesRevenue: number
  averageSaleCheck: number
}

export interface AdminStaffKpiResponse {
  items: AdminStaffKpiItem[]
  generatedAt: string
}
