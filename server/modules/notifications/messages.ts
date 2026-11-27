import { formatNumericDate } from '../../../app/common/utils/dates'
import { formatPrice } from '../../../app/common/utils/prices'

export interface BookingNotificationItem {
  name: string
  sku: string
  quantity: number
  dailyPrice: number
  deposit: number
}

export interface BookingNotificationParams {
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
  items: BookingNotificationItem[]
}

export interface SaleOrderNotificationItem {
  name: string
  sku: string
  quantity: number
  price: number
}

export interface SaleOrderNotificationParams {
  saleOrderId: string
  customerName: string
  email: string
  phone: string
  orderType: 'delivery' | 'self-pickup'
  deliveryAddress: string | null
  pickupPointAddress: string
  totalCost: number
  comment: string | null
  items: SaleOrderNotificationItem[]
}

export interface OverdueBookingNotificationParams {
  bookingId: string
  customerName: string
  email: string | null
  phone: string
  endDate: Date
  rentalPointAddress: string
  totalCost: number
  totalDeposit: number
}

const siteUrl = 'https://duck-prokat.ru'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function formatDate(value: Date) {
  return formatNumericDate(value)
}

function buildAdminLink(path: string, label: string) {
  const href = escapeHtml(`${siteUrl}${path}`)

  return `<a href="${href}">${escapeHtml(label)}</a>`
}

function buildBookingItemsBlock(items: BookingNotificationItem[]) {
  return items.map((item, index) => {
    return [
      `${index + 1}. <b>${escapeHtml(item.name)}</b>`,
      `Артикул: <code>${escapeHtml(item.sku)}</code>`,
      `Количество: ${item.quantity} шт.`,
      `Цена: ${formatPrice(item.dailyPrice)} ₽/сут.`,
      `Залог: ${formatPrice(item.deposit)} ₽`
    ].join('\n')
  }).join('\n\n')
}

function buildSaleItemsBlock(items: SaleOrderNotificationItem[]) {
  return items.map((item, index) => {
    return [
      `${index + 1}. <b>${escapeHtml(item.name)}</b>`,
      `Артикул: <code>${escapeHtml(item.sku)}</code>`,
      `Количество: ${item.quantity} шт.`,
      `Цена: ${formatPrice(item.price)} ₽`
    ].join('\n')
  }).join('\n\n')
}

export function buildBookingNotificationMessage(params: BookingNotificationParams) {
  const orderTypeLabel = params.orderType === 'delivery' ? 'Доставка' : 'Самовывоз'
  const lines = [
    '📦 <b>Новая заявка на аренду</b>',
    '',
    `<b>ID брони:</b> <code>${escapeHtml(params.bookingId)}</code>`,
    buildAdminLink(`/admin/bookings/${params.bookingId}`, 'Открыть аренду в админке'),
    `<b>Клиент:</b> ${escapeHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeHtml(params.phone)}`,
    `<b>Email:</b> ${escapeHtml(params.email)}`,
    `<b>Даты аренды:</b> ${formatDate(params.startDate)} - ${formatDate(params.endDate)}`,
    `<b>Тип получения:</b> ${escapeHtml(orderTypeLabel)}`,
    `<b>Стоимость аренды:</b> ${formatPrice(params.totalCost)} ₽`,
    `<b>Залог:</b> ${formatPrice(params.totalDeposit)} ₽`
  ]

  if (params.orderType === 'delivery' && params.deliveryAddress) {
    lines.splice(8, 0, `<b>Адрес доставки:</b> ${escapeHtml(params.deliveryAddress)}`)
  } else {
    lines.splice(8, 0, `<b>Пункт проката:</b> ${escapeHtml(params.rentalPointAddress)}`)
  }

  if (params.comment) {
    lines.push(`<b>Комментарий:</b> ${escapeHtml(params.comment)}`)
  }

  lines.push('', '<b>Товары:</b>', buildBookingItemsBlock(params.items))

  return lines.join('\n')
}

export function buildSaleOrderNotificationMessage(params: SaleOrderNotificationParams) {
  const orderTypeLabel = params.orderType === 'delivery' ? 'Доставка' : 'Самовывоз'
  const lines = [
    '🛒 <b>Новая заявка на покупку</b>',
    '',
    `<b>ID заказа:</b> <code>${escapeHtml(params.saleOrderId)}</code>`,
    buildAdminLink(`/admin/sales/${params.saleOrderId}`, 'Открыть покупку в админке'),
    `<b>Клиент:</b> ${escapeHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeHtml(params.phone)}`,
    `<b>Email:</b> ${escapeHtml(params.email)}`,
    `<b>Тип получения:</b> ${escapeHtml(orderTypeLabel)}`,
    `<b>Стоимость:</b> ${formatPrice(params.totalCost)} ₽`
  ]

  if (params.orderType === 'delivery' && params.deliveryAddress) {
    lines.splice(8, 0, `<b>Адрес доставки:</b> ${escapeHtml(params.deliveryAddress)}`)
  } else {
    lines.splice(8, 0, `<b>Пункт выдачи:</b> ${escapeHtml(params.pickupPointAddress)}`)
  }

  if (params.comment) {
    lines.push(`<b>Комментарий:</b> ${escapeHtml(params.comment)}`)
  }

  lines.push('', '<b>Товары:</b>', buildSaleItemsBlock(params.items))

  return lines.join('\n')
}

export function buildOverdueBookingNotificationMessage(params: OverdueBookingNotificationParams) {
  const lines = [
    '⏰ <b>Бронь стала просроченной</b>',
    '',
    `<b>ID брони:</b> <code>${escapeHtml(params.bookingId)}</code>`,
    buildAdminLink(`/admin/bookings/${params.bookingId}`, 'Открыть аренду в админке'),
    `<b>Клиент:</b> ${escapeHtml(params.customerName)}`,
    `<b>Телефон:</b> ${escapeHtml(params.phone)}`,
    `<b>Дата окончания:</b> ${formatDate(params.endDate)}`,
    `<b>Пункт проката:</b> ${escapeHtml(params.rentalPointAddress)}`,
    `<b>Стоимость аренды:</b> ${formatPrice(params.totalCost)} ₽`,
    `<b>Залог:</b> ${formatPrice(params.totalDeposit)} ₽`
  ]

  if (params.email) {
    lines.splice(5, 0, `<b>Email:</b> ${escapeHtml(params.email)}`)
  }

  return lines.join('\n')
}
