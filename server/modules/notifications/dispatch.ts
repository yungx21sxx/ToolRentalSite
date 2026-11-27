import type {
  BookingNotificationParams,
  OverdueBookingNotificationParams,
  SaleOrderNotificationParams
} from '#server/modules/notifications/messages'
import {
  sendMaxBookingNotification,
  sendMaxOverdueBookingNotification,
  sendMaxSaleOrderNotification
} from '#server/modules/max/service'
import {
  sendTelegramBookingNotification,
  sendTelegramOverdueBookingNotification,
  sendTelegramSaleOrderNotification
} from '#server/modules/telegram/service'

async function settleChannel(label: string, task: Promise<void>) {
  try {
    await task
  } catch (error) {
    console.error(`[${label}] Failed to send notification`, error)
  }
}

export async function notifyBookingCreated(params: BookingNotificationParams) {
  await Promise.all([
    settleChannel('telegram', sendTelegramBookingNotification(params)),
    settleChannel('max', sendMaxBookingNotification(params))
  ])
}

export async function notifySaleOrderCreated(params: SaleOrderNotificationParams) {
  await Promise.all([
    settleChannel('telegram', sendTelegramSaleOrderNotification(params)),
    settleChannel('max', sendMaxSaleOrderNotification(params))
  ])
}

export async function notifyBookingOverdue(params: OverdueBookingNotificationParams) {
  await Promise.all([
    settleChannel('telegram', sendTelegramOverdueBookingNotification(params)),
    settleChannel('max', sendMaxOverdueBookingNotification(params))
  ])
}
