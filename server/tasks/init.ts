import process from 'node:process'

import { sendTelegramOverdueBookingNotification } from '../modules/telegram/service'
import { findOverdueBookings } from './find-overdue'

const DEFAULT_FIND_OVERDUE_INTERVAL_MS = 5 * 60 * 1000

interface ScheduledTaskDefinition {
  key: string
  intervalMs: number
  run: () => Promise<void>
}

const globalForTasks = globalThis as typeof globalThis & {
  taskIntervals?: Map<string, ReturnType<typeof setInterval>>
  runningTasks?: Set<string>
}

function getTaskIntervals() {
  globalForTasks.taskIntervals ??= new Map()
  return globalForTasks.taskIntervals
}

function getRunningTasks() {
  globalForTasks.runningTasks ??= new Set()
  return globalForTasks.runningTasks
}

function resolveFindOverdueInterval() {
  const rawValue = Number(process.env.FIND_OVERDUE_INTERVAL_MS)

  if (Number.isFinite(rawValue) && rawValue > 0) {
    return rawValue
  }

  return DEFAULT_FIND_OVERDUE_INTERVAL_MS
}

function scheduleTask(task: ScheduledTaskDefinition) {
  const taskIntervals = getTaskIntervals()

  if (taskIntervals.has(task.key)) {
    return
  }

  const runTask = async () => {
    const runningTasks = getRunningTasks()

    if (runningTasks.has(task.key)) {
      return
    }

    runningTasks.add(task.key)

    try {
      await task.run()
    } catch (error) {
      console.error(`[tasks] Failed to run "${task.key}"`, error)
    } finally {
      runningTasks.delete(task.key)
    }
  }

  void runTask()

  taskIntervals.set(
    task.key,
    setInterval(() => {
      void runTask()
    }, task.intervalMs)
  )
}

export function initServerTasks() {
  const tasks: ScheduledTaskDefinition[] = [
    {
      key: 'find-overdue-bookings',
      intervalMs: resolveFindOverdueInterval(),
      run: async () => {
        const result = await findOverdueBookings()

        if (result.updatedCount > 0) {
          for (const booking of result.overdueBookings) {
            try {
              await sendTelegramOverdueBookingNotification({
                bookingId: booking.id,
                customerName: booking.customerName ?? 'Не указан',
                email: booking.customerEmail,
                phone: booking.customerPhone ?? 'Не указан',
                endDate: booking.endDate,
                rentalPointAddress: booking.pickupPoint.address,
                totalCost: booking.totalCost,
                totalDeposit: booking.deposit
              })
            } catch (error) {
              console.error(
                `[tasks] Failed to send overdue booking notification for "${booking.id}"`,
                error
              )
            }
          }

          console.warn(
            `[tasks] Marked ${result.updatedCount} bookings as overdue at ${result.checkedAt.toISOString()}`
          )
        }
      }
    }
  ]

  for (const task of tasks) {
    scheduleTask(task)
  }
}
