export const activityActions = ['Create', 'Update', 'Delete', 'StatusChange'] as const

export type ActivityActionName = typeof activityActions[number]

export interface ActivityQueryDto {
  startDate: string | null
  endDate: string | null
  actions: ActivityActionName[]
  actorId: string | null
}
