import type {
  NormalizedEditEmployeePayload,
  NormalizedEditShiftPayload,
  NormalizedEmployeePayload,
  NormalizedScheduleWeekQuery,
  NormalizedShiftPayload
} from '#server/modules/admin/schedule/types'
import type {
  AdminScheduleEmployeesResponse,
  AdminScheduleUpsertResponse,
  AdminScheduleWeekResponse,
  ScheduleEmployee,
  ScheduleRentalPoint
} from '#shared/types/admin/response/schedule.response'

import type { UserRoles } from '#shared/types/client/response/auth-user.response'

import { prisma } from '#server/shared/prisma'

const staffRoles = ['Admin', 'Employee'] as const

function displayName(user: {
  surname: string | null
  name: string
  patronymic: string | null
}) {
  return [user.surname, user.name, user.patronymic].filter(Boolean).join(' ')
}

function mapEmployee(employee: {
  id: string
  userId: string
  isActive: boolean
  user: {
    name: string
    surname: string | null
    patronymic: string | null
    phone: string
    role: UserRoles
  }
  points: { rentalPointId: string }[]
}): ScheduleEmployee {
  return {
    id: employee.id,
    userId: employee.userId,
    name: displayName(employee.user),
    phone: employee.user.phone,
    role: employee.user.role,
    isActive: employee.isActive,
    rentalPointIds: employee.points.map(point => point.rentalPointId)
  }
}

const employeeSelect = {
  id: true,
  userId: true,
  isActive: true,
  user: {
    select: {
      name: true,
      surname: true,
      patronymic: true,
      phone: true,
      role: true
    }
  },
  points: {
    select: {
      rentalPointId: true
    }
  }
} as const

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function startOfWeek(date: Date) {
  const start = startOfDay(date)
  const day = start.getDay()
  const diff = day === 0 ? -6 : 1 - day
  start.setDate(start.getDate() + diff)
  return start
}

function formatDateOnly(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

async function listRentalPoints(): Promise<ScheduleRentalPoint[]> {
  return prisma.rentalPoint.findMany({
    select: {
      id: true,
      label: true
    },
    orderBy: {
      label: 'asc'
    }
  })
}

async function assertRentalPointsExist(rentalPointIds: string[]) {
  const points = await prisma.rentalPoint.findMany({
    where: {
      id: {
        in: rentalPointIds
      }
    },
    select: {
      id: true
    }
  })

  if (points.length !== rentalPointIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт проката не найден.'
    })
  }
}

async function assertStaffUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      id: true,
      role: true,
      scheduleProfile: {
        select: {
          id: true
        }
      }
    }
  })

  if (!user || !staffRoles.includes(user.role as typeof staffRoles[number])) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Можно добавить только администратора или сотрудника.'
    })
  }

  if (user.scheduleProfile) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Этот пользователь уже есть в графике.'
    })
  }
}

async function assertShiftAllowed(
  payload: NormalizedShiftPayload,
  shiftId?: string
) {
  const employee = await prisma.employee.findUnique({
    where: {
      id: payload.employeeId
    },
    select: {
      id: true,
      isActive: true,
      points: {
        select: {
          rentalPointId: true
        }
      }
    }
  })

  if (!employee) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Сотрудник не найден.'
    })
  }

  const assigned = employee.points.some(point => point.rentalPointId === payload.rentalPointId)

  if (!assigned) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Сотрудник не привязан к выбранному пункту проката.'
    })
  }

  if (!shiftId && !employee.isActive) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя создать смену неактивному сотруднику.'
    })
  }

  if (shiftId) {
    const current = await prisma.shift.findUnique({
      where: {
        id: shiftId
      },
      select: {
        employeeId: true
      }
    })

    if (!current) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Смена не найдена.'
      })
    }

    if (current.employeeId !== employee.id && !employee.isActive) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Нельзя создать смену неактивному сотруднику.'
      })
    }
  }

  const overlap = await prisma.shift.findFirst({
    where: {
      employeeId: payload.employeeId,
      ...(shiftId
        ? {
            id: {
              not: shiftId
            }
          }
        : {}),
      startsAt: {
        lt: payload.endsAt
      },
      endsAt: {
        gt: payload.startsAt
      }
    },
    select: {
      id: true
    }
  })

  if (overlap) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Смена пересекается с другой сменой этого сотрудника.'
    })
  }
}

export async function getAdminScheduleWeek(
  query: NormalizedScheduleWeekQuery
): Promise<AdminScheduleWeekResponse> {
  const weekStart = startOfWeek(query.from)
  const weekEnd = addDays(weekStart, 7)

  if (query.rentalPointId) {
    const point = await prisma.rentalPoint.findUnique({
      where: {
        id: query.rentalPointId
      },
      select: {
        id: true
      }
    })

    if (!point) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Выбранный пункт проката не найден.'
      })
    }
  }

  const pointFilter = query.rentalPointId
    ? {
        points: {
          some: {
            rentalPointId: query.rentalPointId
          }
        }
      }
    : {}
  const shiftFilter = query.rentalPointId
    ? {
        rentalPointId: query.rentalPointId
      }
    : {}

  const [rentalPoints, employees, shifts] = await Promise.all([
    listRentalPoints(),
    prisma.employee.findMany({
      where: {
        OR: [
          {
            isActive: true,
            ...pointFilter
          },
          {
            shifts: {
              some: {
                startsAt: {
                  lt: weekEnd
                },
                endsAt: {
                  gt: weekStart
                },
                ...shiftFilter
              }
            }
          }
        ]
      },
      select: employeeSelect,
      orderBy: {
        user: {
          name: 'asc'
        }
      }
    }),
    prisma.shift.findMany({
      where: {
        startsAt: {
          lt: weekEnd
        },
        endsAt: {
          gt: weekStart
        },
        ...shiftFilter
      },
      select: {
        id: true,
        employeeId: true,
        rentalPointId: true,
        startsAt: true,
        endsAt: true,
        rentalPoint: {
          select: {
            label: true
          }
        }
      },
      orderBy: {
        startsAt: 'asc'
      }
    })
  ])

  const employeeIds = new Set(employees.map(employee => employee.id))

  return {
    weekStart: formatDateOnly(weekStart),
    weekEnd: formatDateOnly(weekEnd),
    rentalPoints,
    employees: employees.map(mapEmployee),
    shifts: shifts
      .filter(shift => employeeIds.has(shift.employeeId))
      .map(shift => ({
        id: shift.id,
        employeeId: shift.employeeId,
        rentalPointId: shift.rentalPointId,
        rentalPointLabel: shift.rentalPoint.label,
        startsAt: shift.startsAt.toISOString(),
        endsAt: shift.endsAt.toISOString()
      }))
  }
}

export async function getAdminScheduleEmployees(): Promise<AdminScheduleEmployeesResponse> {
  const [rentalPoints, employees, candidates] = await Promise.all([
    listRentalPoints(),
    prisma.employee.findMany({
      select: employeeSelect,
      orderBy: {
        user: {
          name: 'asc'
        }
      }
    }),
    prisma.user.findMany({
      where: {
        role: {
          in: [...staffRoles]
        },
        scheduleProfile: null
      },
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        phone: true,
        role: true
      },
      orderBy: {
        name: 'asc'
      }
    })
  ])

  return {
    rentalPoints,
    employees: employees.map(mapEmployee),
    candidates: candidates.map(user => ({
      id: user.id,
      name: displayName(user),
      phone: user.phone,
      role: user.role
    }))
  }
}

export async function createAdminEmployee(
  payload: NormalizedEmployeePayload
): Promise<AdminScheduleUpsertResponse> {
  await assertRentalPointsExist(payload.rentalPointIds)
  await assertStaffUser(payload.userId)

  const employee = await prisma.employee.create({
    data: {
      userId: payload.userId,
      isActive: payload.isActive,
      points: {
        create: payload.rentalPointIds.map(rentalPointId => ({
          rentalPointId
        }))
      }
    },
    select: {
      id: true
    }
  })

  return {
    id: employee.id
  }
}

export async function updateAdminEmployee(
  payload: NormalizedEditEmployeePayload
): Promise<AdminScheduleUpsertResponse> {
  const existing = await prisma.employee.findUnique({
    where: {
      id: payload.id
    },
    select: {
      id: true
    }
  })

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Сотрудник не найден.'
    })
  }

  await assertRentalPointsExist(payload.rentalPointIds)

  const blockingShift = await prisma.shift.findFirst({
    where: {
      employeeId: payload.id,
      rentalPointId: {
        notIn: payload.rentalPointIds
      }
    },
    select: {
      id: true
    }
  })

  if (blockingShift) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Нельзя убрать пункт проката, пока на нём есть смены сотрудника.'
    })
  }

  await prisma.$transaction([
    prisma.employee.update({
      where: {
        id: payload.id
      },
      data: {
        isActive: payload.isActive
      }
    }),
    prisma.employeeRentalPoint.deleteMany({
      where: {
        employeeId: payload.id
      }
    }),
    prisma.employeeRentalPoint.createMany({
      data: payload.rentalPointIds.map(rentalPointId => ({
        employeeId: payload.id,
        rentalPointId
      }))
    })
  ])

  return {
    id: payload.id
  }
}

export async function createAdminShift(
  payload: NormalizedShiftPayload
): Promise<AdminScheduleUpsertResponse> {
  await assertShiftAllowed(payload)

  const shift = await prisma.shift.create({
    data: {
      employeeId: payload.employeeId,
      rentalPointId: payload.rentalPointId,
      startsAt: payload.startsAt,
      endsAt: payload.endsAt
    },
    select: {
      id: true
    }
  })

  return {
    id: shift.id
  }
}

export async function updateAdminShift(
  payload: NormalizedEditShiftPayload
): Promise<AdminScheduleUpsertResponse> {
  await assertShiftAllowed(payload, payload.id)

  await prisma.shift.update({
    where: {
      id: payload.id
    },
    data: {
      employeeId: payload.employeeId,
      rentalPointId: payload.rentalPointId,
      startsAt: payload.startsAt,
      endsAt: payload.endsAt
    }
  })

  return {
    id: payload.id
  }
}

export async function deleteAdminShift(shiftId: string): Promise<AdminScheduleUpsertResponse> {
  const id = shiftId.trim()

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Смена указана некорректно.'
    })
  }

  const existing = await prisma.shift.findUnique({
    where: {
      id
    },
    select: {
      id: true
    }
  })

  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Смена не найдена.'
    })
  }

  await prisma.shift.delete({
    where: {
      id
    }
  })

  return {
    id
  }
}
