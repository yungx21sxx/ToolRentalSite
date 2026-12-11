import type { BookingStatus } from '#shared/enums/bookings'
import type { SaleOrderStatus } from '#shared/enums/sale-orders'
import type {
  ActivityActionName,
  ActivityEntityTypeName,
  ActivityQueryDto
} from '#shared/types/admin/dto/activity-query.dto'

import type {
  ActivityActorOption,
  ActivityJournalResponse,
  ActivityLogItem
} from '#shared/types/admin/response/activity.response'
import type { ActivityAction, ActivityEntityType, Prisma } from '../../../../prisma/generated/client'
import { prisma } from '#server/shared/prisma'
import { bookingStatusLabel, saleOrderStatusLabel } from '#shared/orders/status'
import {
  activityActions,
  activityEntityTypes
} from '#shared/types/admin/dto/activity-query.dto'

export interface WriteActivityLogInput {
  actorId: string | null
  action: ActivityAction
  entityType: ActivityEntityType
  entityId: string
  entityLabel: string
  summary: string
  previousStatus?: string | null
  nextStatus?: string | null
}

function buildActorName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function activityStatusLabel(entityType: string, status: string | null | undefined) {
  if (!status) {
    return '—'
  }

  if (entityType === 'SaleOrder') {
    return saleOrderStatusLabel[status as SaleOrderStatus] ?? status
  }

  if (entityType === 'Booking') {
    return bookingStatusLabel[status as BookingStatus] ?? status
  }

  return status
}

export function formatActivityStatusChange(
  entityType: 'Booking' | 'SaleOrder',
  previousStatus: string | null | undefined,
  nextStatus: string | null | undefined
) {
  const title = entityType === 'SaleOrder' ? 'Статус продажи' : 'Статус аренды'

  return `${title}: ${activityStatusLabel(entityType, previousStatus)} → ${activityStatusLabel(entityType, nextStatus)}`
}

export async function writeActivityLog(
  tx: Prisma.TransactionClient,
  input: WriteActivityLogInput
) {
  let actorId: string | null = null
  let actorName: string | null = null

  if (input.actorId) {
    const actor = await tx.user.findUnique({
      where: {
        id: input.actorId
      },
      select: {
        name: true,
        surname: true,
        patronymic: true
      }
    })

    if (actor) {
      actorId = input.actorId
      actorName = buildActorName(actor.name, actor.surname, actor.patronymic) || null
    }
  }

  await tx.activityLog.create({
    data: {
      actorId,
      actorName,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      entityLabel: input.entityLabel,
      previousStatus: input.previousStatus ?? null,
      nextStatus: input.nextStatus ?? null,
      summary: input.summary
    }
  })
}

const activityActionSet = new Set<string>(activityActions)
const activityEntityTypeSet = new Set<string>(activityEntityTypes)

function buildPersonName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function parseDateValue(value: string) {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch

    return new Date(Number(year), Number(month) - 1, Number(day))
  }

  return new Date(value)
}

function normalizeOptionalDate(value: string | null | undefined, label: string) {
  const normalizedValue = value?.trim()

  if (!normalizedValue) {
    return null
  }

  const parsedDate = parseDateValue(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return parsedDate
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function normalizeActivityQuery(dto: ActivityQueryDto) {
  const startDate = normalizeOptionalDate(dto?.startDate, 'Дата начала периода')
  const endDate = normalizeOptionalDate(dto?.endDate, 'Дата окончания периода')

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата начала периода не может быть позже даты окончания.'
    })
  }

  const actions = [...new Set((dto?.actions ?? []).filter((action): action is ActivityActionName => {
    return activityActionSet.has(action)
  }))]
  const entityTypes = [...new Set((dto?.entityTypes ?? []).filter((entityType): entityType is ActivityEntityTypeName => {
    return activityEntityTypeSet.has(entityType)
  }))]

  return {
    startDate,
    endDate,
    actions,
    entityTypes,
    actorId: dto?.actorId?.trim() || null
  }
}

function isActivityEntityType(value: string): value is ActivityEntityTypeName {
  return activityEntityTypeSet.has(value)
}

export async function getAdminActivityJournal(dto: ActivityQueryDto): Promise<ActivityJournalResponse> {
  const filters = normalizeActivityQuery(dto)
  const endDateExclusive = filters.endDate ? addDays(filters.endDate, 1) : null
  const where = {
    ...(filters.actorId
      ? {
          actorId: filters.actorId
        }
      : {}),
    ...(filters.actions.length
      ? {
          action: {
            in: filters.actions
          }
        }
      : {}),
    ...(filters.entityTypes.length
      ? {
          entityType: {
            in: filters.entityTypes
          }
        }
      : {}),
    ...((filters.startDate || endDateExclusive)
      ? {
          createdAt: {
            ...(filters.startDate ? { gte: filters.startDate } : {}),
            ...(endDateExclusive ? { lt: endDateExclusive } : {})
          }
        }
      : {})
  }

  const [grouped, rows, actors] = await Promise.all([
    prisma.activityLog.groupBy({
      by: ['action'],
      where,
      _count: true
    }),
    prisma.activityLog.findMany({
      where,
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        createdAt: true,
        action: true,
        entityType: true,
        entityId: true,
        entityLabel: true,
        actorId: true,
        actorName: true,
        previousStatus: true,
        nextStatus: true,
        summary: true
      }
    }),
    prisma.user.findMany({
      where: {
        role: {
          in: ['Admin', 'Employee']
        }
      },
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        role: true
      },
      orderBy: [
        {
          surname: 'asc'
        },
        {
          name: 'asc'
        }
      ]
    })
  ])

  const counts: Record<ActivityActionName, number> = {
    Create: 0,
    Update: 0,
    Delete: 0,
    StatusChange: 0
  }

  for (const row of grouped) {
    if (activityActionSet.has(row.action)) {
      counts[row.action] = row._count
    }
  }

  const expenseIds = [...new Set(
    rows.filter(row => row.entityType === 'Expense').map(row => row.entityId)
  )]
  const expenses = expenseIds.length
    ? await prisma.expense.findMany({
        where: {
          id: {
            in: expenseIds
          }
        },
        select: {
          id: true,
          amount: true
        }
      })
    : []
  const expenseAmounts = new Map(expenses.map(expense => [expense.id, expense.amount]))

  const items: ActivityLogItem[] = rows.flatMap((row) => {
    if (!activityActionSet.has(row.action) || !isActivityEntityType(row.entityType)) {
      return []
    }

    const expenseAmount = row.entityType === 'Expense'
      ? expenseAmounts.get(row.entityId) ?? null
      : null
    const hasRawStatusName = /\b(?:SiteRequest|InProgress|Booked|Cancelled|Closed|Overdue|Sold)\b/.test(row.summary)
    const summary = row.action === 'StatusChange' && hasRawStatusName
      ? formatActivityStatusChange(
          row.entityType === 'SaleOrder' ? 'SaleOrder' : 'Booking',
          row.previousStatus,
          row.nextStatus
        )
      : row.summary

    return [{
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      entityLabel: row.entityLabel,
      actorId: row.actorId,
      actorName: row.actorName,
      expenseAmount,
      summary
    }]
  })

  return {
    summary: {
      total: counts.Create + counts.Update + counts.Delete + counts.StatusChange,
      created: counts.Create,
      updated: counts.Update + counts.StatusChange,
      deleted: counts.Delete,
      statusChanged: counts.StatusChange
    },
    items,
    actors: actors.flatMap((actor): ActivityActorOption[] => {
      if (actor.role !== 'Admin' && actor.role !== 'Employee') {
        return []
      }

      return [{
        id: actor.id,
        name: buildPersonName(actor.name, actor.surname, actor.patronymic) || actor.name,
        role: actor.role
      }]
    })
  }
}
