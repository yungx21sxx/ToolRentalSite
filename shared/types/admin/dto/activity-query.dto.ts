export const activityActions = ['Create', 'Update', 'Delete', 'StatusChange'] as const
export const activityEntityTypes = ['Product', 'Booking', 'User', 'SaleOrder', 'Expense'] as const

export type ActivityActionName = typeof activityActions[number]
export type ActivityEntityTypeName = typeof activityEntityTypes[number]

export interface ActivityQueryDto {
  startDate: string | null
  endDate: string | null
  actions: ActivityActionName[]
  entityTypes: ActivityEntityTypeName[]
  actorId: string | null
}
