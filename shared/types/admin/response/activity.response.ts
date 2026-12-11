import type {
  ActivityActionName,
  ActivityEntityTypeName
} from '#shared/types/admin/dto/activity-query.dto'

export type { ActivityEntityTypeName } from '#shared/types/admin/dto/activity-query.dto'
export { activityEntityTypes } from '#shared/types/admin/dto/activity-query.dto'

export interface ActivitySummary {
  total: number
  created: number
  updated: number
  deleted: number
  statusChanged: number
}

export interface ActivityActorOption {
  id: string
  name: string
  role: 'Admin' | 'Employee'
}

export interface ActivityLogItem {
  id: string
  createdAt: string
  action: ActivityActionName
  entityType: ActivityEntityTypeName
  entityId: string
  entityLabel: string
  actorId: string | null
  actorName: string | null
  expenseAmount: number | null
  summary: string
}

export interface ActivityJournalResponse {
  summary: ActivitySummary
  items: ActivityLogItem[]
  actors: ActivityActorOption[]
}
