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
import { saveAdminNotification } from '#server/modules/notifications/save'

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
  const text = buildBookingNotificationMessage(params)

  await saveAdminNotification({
    type: 'Booking',
    text,
    bookingId: params.bookingId
  })
  await sendTelegramMessage(text)
}

export async function sendTelegramSaleOrderNotification(params: SaleOrderNotificationParams) {
  const text = buildSaleOrderNotificationMessage(params)

  await saveAdminNotification({
    type: 'SaleOrder',
    text,
    saleOrderId: params.saleOrderId
  })
  await sendTelegramMessage(text)
}

export async function sendTelegramOverdueBookingNotification(params: OverdueBookingNotificationParams) {
  const text = buildOverdueBookingNotificationMessage(params)

  await saveAdminNotification({
    type: 'OverdueBooking',
    text,
    bookingId: params.bookingId
  })
  await sendTelegramMessage(text)
}
