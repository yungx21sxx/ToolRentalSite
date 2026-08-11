import type { AdminCreateUserDto, AdminEditUserDto, AdminUserFormResponse } from '#shared/types/admin/user-crud'
import type { AdminUserFormState } from '../types/form'

import { defineStore } from 'pinia'
import { reactive } from 'vue'

function createEmptyState(): AdminUserFormState {
  return {
    role: 'User',
    name: '',
    surname: '',
    patronymic: '',
    source: 'Manual',
    email: '',
    phone: '',
    address: '',
    comment: '',
    clientType: 'Individual',
    birthday: '',
    passportSeries: '',
    passportNumber: '',
    passportIssuedBy: '',
    passportDepartmentCode: '',
    passportIssuedAt: '',
    birthPlace: ''
  }
}

export const useAdminUserFormStore = defineStore('admin-user-form', () => {
  const state = reactive<AdminUserFormState>(createEmptyState())

  function resetState() {
    Object.assign(state, createEmptyState())
  }

  function initialize(response: AdminUserFormResponse) {
    Object.assign(state, {
      role: response.user?.role ?? 'User',
      name: response.user?.name ?? '',
      surname: response.user?.surname ?? '',
      patronymic: response.user?.patronymic ?? '',
      source: response.user?.source ?? 'Manual',
      email: response.user?.email ?? '',
      phone: response.user?.phone ?? '',
      address: response.user?.address ?? '',
      comment: response.user?.comment ?? '',
      clientType: response.user?.clientType ?? 'Individual',
      birthday: response.user?.birthday ?? '',
      passportSeries: response.user?.passportSeries ?? '',
      passportNumber: response.user?.passportNumber ?? '',
      passportIssuedBy: response.user?.passportIssuedBy ?? '',
      passportDepartmentCode: response.user?.passportDepartmentCode ?? '',
      passportIssuedAt: response.user?.passportIssuedAt ?? '',
      birthPlace: response.user?.birthPlace ?? ''
    } satisfies AdminUserFormState)
  }

  function clear() {
    resetState()
  }

  function buildCreatePayload(): AdminCreateUserDto {
    return {
      role: state.role,
      name: state.name.trim(),
      surname: state.surname.trim() || null,
      patronymic: state.patronymic.trim() || null,
      source: state.source,
      email: state.email.trim() || null,
      phone: state.phone.trim(),
      address: state.address.trim() || null,
      comment: state.comment.trim() || null,
      clientType: state.clientType,
      birthday: state.birthday || null,
      passportSeries: state.passportSeries.trim() || null,
      passportNumber: state.passportNumber.trim() || null,
      passportIssuedBy: state.passportIssuedBy.trim() || null,
      passportDepartmentCode: state.passportDepartmentCode.trim() || null,
      passportIssuedAt: state.passportIssuedAt || null,
      birthPlace: state.birthPlace.trim() || null
    }
  }

  function buildUpdatePayload(userId: string): AdminEditUserDto {
    return {
      id: userId,
      ...buildCreatePayload()
    }
  }

  return {
    state,
    initialize,
    clear,
    buildCreatePayload,
    buildUpdatePayload
  }
})
