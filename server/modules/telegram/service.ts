import { formatNumericDate } from '../../../app/common/utils/dates'
import { formatPrice } from '../../../app/common/utils/prices'

interface TelegramBookingNotificationItem {
  name: string
  sku: string
  quantity: number
  dailyPrice: number
  deposit: number
}

interface SendTelegramBookingNotificationParams {
  bookingId: string
  customerName: string
  email: string
  phone: string
  startDate: Date
  endDate: Date
  orderType: 'delivery' | 'self-pickup'
  deliveryAddress: string | null
  rentalPointAddress: string
  totalCost: number
  totalDeposit: number
  comment: string | null
  items: TelegramBookingNotificationItem[]
}

interface TelegramSaleOrderNotificationItem {
  name: string
  sku: string
  quantity: number
  price: number
}

interface SendTelegramSaleOrderNotificationParams {
  saleOrderId: string
  customerName: string
  email: string
  phone: string
  orderType: 'delivery' | 'self-pickup'
  deliveryAddress: string | null
  pickupPointAddress: string
  totalCost: number
  comment: string | null
  items: TelegramSaleOrderNotificationItem[]
}

interface SendTelegramOverdueBookingNotificationParams {
  bookingId: string
  customerName: string
  email: string | null
  phone: string
  endDate: Date
  rentalPointAddress: string
  totalCost: number
  totalDeposit: number
}

function escapeTelegramHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function formatDate(value: Date) {
  return formatNumericDate(value)
}

const siteUrl = 'https://duck-prokat.ru'

function buildAdminLink(path: string, label: string) {
  const href = escapeTelegramHtml(`${siteUrl}${path}`)

  return `<a href="${href}">${escapeTelegramHtml(label)}</a>`
}

function buildItemsBlock(items: TelegramBookingNotificationItem[]) {
  return items.map((item, index) => {
    return [
      `${index + 1}. <b>${escapeTelegramHtml(item.name)}</b>`,
      `Артикул: <code>${escapeTelegramHtml(item.sku)}</code>`,
      `Количество: ${item.quantity} шт.`,
      `Цена: ${formatPrice(item.dailyPrice)} ₽/сут.`,
      `Залог: ${formatPrice(item.deposit)} ₽`
    ].join('\n')
  }).join('\n\n')
}

function buildBookingNotificationMessage(params: SendTelegramBookingNotificationParams) {
  const orderTypeLabel = params.orderType === 'delivery' ? 'Доставка' : 'Самовывоз'
  const lines = [
    '📦 <b>Новая заявка на аренду</b>',
    '',
    `<b>ID брони:</b> <code>${escapeTelegramHtml(params.bookingId)}</code>`,
    buildAdminLink(`/admin/bookings/${params.bookingId}`, 'Открыть аренду в админке'),
    `<b>Клиент:</b> ${escapeTelegramHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeTelegramHtml(params.phone)}`,
    `<b>Email:</b> ${escapeTelegramHtml(params.email)}`,
    `<b>Даты аренды:</b> ${formatDate(params.startDate)} - ${formatDate(params.endDate)}`,
    `<b>Тип получения:</b> ${escapeTelegramHtml(orderTypeLabel)}`,
    `<b>Стоимость аренды:</b> ${formatPrice(params.totalCost)} ₽`,
    `<b>Залог:</b> ${formatPrice(params.totalDeposit)} ₽`
  ]

  if (params.orderType === 'delivery' && params.deliveryAddress) {
    lines.splice(8, 0, `<b>Адрес доставки:</b> ${escapeTelegramHtml(params.deliveryAddress)}`)
  } else {
    lines.splice(8, 0, `<b>Пункт проката:</b> ${escapeTelegramHtml(params.rentalPointAddress)}`)
  }

  if (params.comment) {
    lines.push(`<b>Комментарий:</b> ${escapeTelegramHtml(params.comment)}`)
  }

  lines.push('', '<b>Товары:</b>', buildItemsBlock(params.items))

  return lines.join('\n')
}

function buildSaleItemsBlock(items: TelegramSaleOrderNotificationItem[]) {
  return items.map((item, index) => {
    return [
      `${index + 1}. <b>${escapeTelegramHtml(item.name)}</b>`,
      `Артикул: <code>${escapeTelegramHtml(item.sku)}</code>`,
      `Количество: ${item.quantity} шт.`,
      `Цена: ${formatPrice(item.price)} ₽`
    ].join('\n')
  }).join('\n\n')
}

function buildSaleOrderNotificationMessage(params: SendTelegramSaleOrderNotificationParams) {
  const orderTypeLabel = params.orderType === 'delivery' ? 'Доставка' : 'Самовывоз'
  const lines = [
    '🛒 <b>Новая заявка на покупку</b>',
    '',
    `<b>ID заказа:</b> <code>${escapeTelegramHtml(params.saleOrderId)}</code>`,
    buildAdminLink(`/admin/sales/${params.saleOrderId}`, 'Открыть покупку в админке'),
    `<b>Клиент:</b> ${escapeTelegramHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeTelegramHtml(params.phone)}`,
    `<b>Email:</b> ${escapeTelegramHtml(params.email)}`,
    `<b>Тип получения:</b> ${escapeTelegramHtml(orderTypeLabel)}`,
    `<b>Стоимость:</b> ${formatPrice(params.totalCost)} ₽`
  ]

  if (params.orderType === 'delivery' && params.deliveryAddress) {
    lines.splice(8, 0, `<b>Адрес доставки:</b> ${escapeTelegramHtml(params.deliveryAddress)}`)
  } else {
    lines.splice(8, 0, `<b>Пункт выдачи:</b> ${escapeTelegramHtml(params.pickupPointAddress)}`)
  }

  if (params.comment) {
    lines.push(`<b>Комментарий:</b> ${escapeTelegramHtml(params.comment)}`)
  }

  lines.push('', '<b>Товары:</b>', buildSaleItemsBlock(params.items))

  return lines.join('\n')
}

function buildOverdueBookingNotificationMessage(params: SendTelegramOverdueBookingNotificationParams) {
  const lines = [
    '⏰ <b>Бронь стала просроченной</b>',
    '',
    `<b>ID брони:</b> <code>${escapeTelegramHtml(params.bookingId)}</code>`,
    buildAdminLink(`/admin/bookings/${params.bookingId}`, 'Открыть аренду в админке'),
    `<b>Клиент:</b> ${escapeTelegramHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeTelegramHtml(params.phone)}`,
    `<b>Дата окончания:</b> ${formatDate(params.endDate)}`,
    `<b>Пункт проката:</b> ${escapeTelegramHtml(params.rentalPointAddress)}`,
    `<b>Стоимость аренды:</b> ${formatPrice(params.totalCost)} ₽`,
    `<b>Залог:</b> ${formatPrice(params.totalDeposit)} ₽`
  ]

  if (params.email) {
    lines.splice(5, 0, `<b>Email:</b> ${escapeTelegramHtml(params.email)}`)
  }

  return lines.join('\n')
}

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

export async function sendTelegramBookingNotification(params: SendTelegramBookingNotificationParams) {
  await sendTelegramMessage(buildBookingNotificationMessage(params))
}

export async function sendTelegramSaleOrderNotification(params: SendTelegramSaleOrderNotificationParams) {
  await sendTelegramMessage(buildSaleOrderNotificationMessage(params))
}

export async function sendTelegramOverdueBookingNotification(params: SendTelegramOverdueBookingNotificationParams) {
  await sendTelegramMessage(buildOverdueBookingNotificationMessage(params))
}
