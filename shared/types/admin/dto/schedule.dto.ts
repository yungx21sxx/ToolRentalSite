export interface AdminCreateEmployeeDto {
  userId: string
  isActive: boolean
  rentalPointIds: string[]
}

export interface AdminEditEmployeeDto {
  id: string
  isActive: boolean
  rentalPointIds: string[]
}

export interface AdminShiftPayload {
  employeeId: string
  rentalPointId: string
  startsAt: string
  endsAt: string
}

export interface AdminCreateShiftDto extends AdminShiftPayload {}

export interface AdminEditShiftDto extends AdminShiftPayload {
  id: string
}
