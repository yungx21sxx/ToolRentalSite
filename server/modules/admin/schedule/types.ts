export interface NormalizedEmployeePayload {
  userId: string
  isActive: boolean
  rentalPointIds: string[]
}

export interface NormalizedEditEmployeePayload {
  id: string
  isActive: boolean
  rentalPointIds: string[]
}

export interface NormalizedShiftPayload {
  employeeId: string
  rentalPointId: string
  startsAt: Date
  endsAt: Date
}

export interface NormalizedEditShiftPayload extends NormalizedShiftPayload {
  id: string
}

export interface NormalizedScheduleWeekQuery {
  from: Date
  rentalPointId: string | null
}
