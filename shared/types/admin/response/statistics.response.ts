import type { BookingStatus } from '#shared/enums/bookings'

export interface AdminStatisticsRevenuePoint {
  key: string
  label: string
  revenue: number
  bookings: number
  salesRevenue: number
  sales: number
  deposits: number
}

export interface AdminStatisticsStatusItem {
  status: BookingStatus
  label: string
  count: number
}

export interface AdminStatisticsPickupPointItem {
  id: string
  label: string
  bookings: number
  activeBookings: number
  revenue: number
}

export interface AdminStatisticsRentalPointOption {
  id: string
  label: string
}

export interface AdminStatisticsSubCategoryRevenueItem {
  id: string
  label: string
  bookings: number
  revenue: number
}

export interface AdminStatisticsCategoryRevenueItem {
  id: string
  slug: string
  label: string
  bookings: number
  revenue: number
  subCategories: AdminStatisticsSubCategoryRevenueItem[]
}

export interface AdminStatisticsOverview {
  totalRevenue: number
  totalExpenses: number
  currentMonthRevenue: number
  previousMonthRevenue: number
  revenueGrowth: number | null
  averageCheck: number
  totalDeposits: number
  heldDeposits: number
  totalBookings: number
  totalSalesRevenue: number
  totalSales: number
  soldSales: number
  pendingSales: number
  averageSaleCheck: number
  activeBookings: number
  pendingBookings: number
  completedBookings: number
  overdueBookings: number
  cancelledBookings: number
}

export interface AdminStatisticsResponse {
  overview: AdminStatisticsOverview
  revenueDynamics: AdminStatisticsRevenuePoint[]
  revenueByCategory: AdminStatisticsCategoryRevenueItem[]
  bookingsByStatus: AdminStatisticsStatusItem[]
  pickupPoints: AdminStatisticsPickupPointItem[]
  rentalPointOptions: AdminStatisticsRentalPointOption[]
  generatedAt: string
}
