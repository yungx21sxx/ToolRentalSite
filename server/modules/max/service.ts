import type {
  BookingNotificationParams,
  OverdueBookingNotificationParams,
  SaleOrderNotificationParams
} from '#server/modules/notifications/messages'
import {
  buildBookingNotificationMessage,
  buildOverdueBookingNotificationMessage,
  buildSaleOrderNotificationMessage
} from '#server/modules/notifications/messages'
import { maxFetch } from '#server/modules/max/client'

async function sendMaxMessage(text: string) {
  const config = useRuntimeConfig()
  const botToken = config.maxBotToken
  const chatId = config.maxChatId

  if (!botToken || !chatId) {
    console.warn('[max] MAX_BOT_TOKEN or MAX_CHAT_ID is not configured')
    return
  }

  const response = await maxFetch(`/messages?chat_id=${encodeURIComponent(String(chatId))}&disable_link_preview=true`, {
    method: 'POST',
    headers: {
      'Authorization': String(botToken),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text,
      format: 'html'
    })
  })

  if (!response.ok) {
    const errorText = await response.text()

    throw new Error(`MAX API request failed with status ${response.status}: ${errorText}`)
  }
}

export async function sendMaxBookingNotification(params: BookingNotificationParams) {
  await sendMaxMessage(buildBookingNotificationMessage(params))
}

export async function sendMaxSaleOrderNotification(params: SaleOrderNotificationParams) {
  await sendMaxMessage(buildSaleOrderNotificationMessage(params))
}

export async function sendMaxOverdueBookingNotification(params: OverdueBookingNotificationParams) {
  await sendMaxMessage(buildOverdueBookingNotificationMessage(params))
}
