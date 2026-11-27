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

async function sendTelegramMessage(text: string) {
  const config = useRuntimeConfig()
  const botToken = config.telegramBotToken
  const chatId = config.telegramChatId

  if (!botToken || !chatId) {
    console.warn('[telegram] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not configured')
    return
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    })
  })

  if (!response.ok) {
    const errorText = await response.text()

    throw new Error(`Telegram API request failed with status ${response.status}: ${errorText}`)
  }
}

export async function sendTelegramBookingNotification(params: BookingNotificationParams) {
  await sendTelegramMessage(buildBookingNotificationMessage(params))
}

export async function sendTelegramSaleOrderNotification(params: SaleOrderNotificationParams) {
  await sendTelegramMessage(buildSaleOrderNotificationMessage(params))
}

export async function sendTelegramOverdueBookingNotification(params: OverdueBookingNotificationParams) {
  await sendTelegramMessage(buildOverdueBookingNotificationMessage(params))
}
