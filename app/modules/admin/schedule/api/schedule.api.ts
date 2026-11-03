import type {
  AdminCreateEmployeeDto,
  AdminCreateShiftDto,
  AdminEditEmployeeDto,
  AdminEditShiftDto
} from '#shared/types/admin/dto/schedule.dto'
import type {
  AdminScheduleEmployeesResponse,
  AdminScheduleUpsertResponse,
  AdminScheduleWeekResponse
} from '#shared/types/admin/response/schedule.response'

import { apiFetch } from '~/common/api/client'

export function fetchAdminScheduleWeek(from: string, rentalPointId: string | null) {
  return apiFetch<AdminScheduleWeekResponse>('/api/admin/schedule/week', {
    query: {
      from,
      ...(rentalPointId
        ? {
            rentalPointId
          }
        : {})
    }
  })
}

export function fetchAdminScheduleEmployees() {
  return apiFetch<AdminScheduleEmployeesResponse>('/api/admin/schedule/employees')
}

export function createAdminEmployeeRequest(dto: AdminCreateEmployeeDto) {
  return apiFetch<AdminScheduleUpsertResponse>('/api/admin/schedule/employees/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Сотрудник сохранён.'
  })
}

export function editAdminEmployeeRequest(dto: AdminEditEmployeeDto) {
  return apiFetch<AdminScheduleUpsertResponse>('/api/admin/schedule/employees/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Сотрудник сохранён.'
  })
}

export function createAdminShiftRequest(dto: AdminCreateShiftDto) {
  return apiFetch<AdminScheduleUpsertResponse>('/api/admin/schedule/shifts/create', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Смена сохранена.'
  })
}

export function editAdminShiftRequest(dto: AdminEditShiftDto) {
  return apiFetch<AdminScheduleUpsertResponse>('/api/admin/schedule/shifts/edit', {
    method: 'POST',
    body: dto,
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Смена сохранена.'
  })
}

export function deleteAdminShiftRequest(id: string) {
  return apiFetch<AdminScheduleUpsertResponse>(`/api/admin/schedule/shifts/${id}`, {
    method: 'DELETE',
    alerts: {
      error: true,
      success: true
    },
    successMessege: 'Смена удалена.'
  })
}
