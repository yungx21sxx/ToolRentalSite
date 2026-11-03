import type { UserRoles } from '#shared/types/client/response/auth-user.response'

export interface ScheduleRentalPoint {
  id: string
  label: string
}

export interface ScheduleEmployee {
  id: string
  userId: string
  name: string
  phone: string
  role: UserRoles
  isActive: boolean
  rentalPointIds: string[]
}

export interface ScheduleStaffCandidate {
  id: string
  name: string
  phone: string
  role: UserRoles
}

export interface ScheduleShift {
  id: string
  employeeId: string
  rentalPointId: string
  rentalPointLabel: string
  startsAt: string
  endsAt: string
}

export interface AdminScheduleWeekResponse {
  weekStart: string
  weekEnd: string
  rentalPoints: ScheduleRentalPoint[]
  employees: ScheduleEmployee[]
  shifts: ScheduleShift[]
}

export interface AdminScheduleEmployeesResponse {
  rentalPoints: ScheduleRentalPoint[]
  employees: ScheduleEmployee[]
  candidates: ScheduleStaffCandidate[]
}

export interface AdminScheduleUpsertResponse {
  id: string
}

