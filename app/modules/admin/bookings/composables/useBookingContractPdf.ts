import type { AdminBookingFormValue } from '#shared/types/admin/booking-crud'
import type { AdminBookingTableRowResponse } from '#shared/types/admin/response/booking-table.response'
import type { AdminUserInfoValue } from '#shared/types/admin/response/user-info.response'
import type { BookingContractDocumentData, BookingContractDocumentParty } from '../types/contract'

import { nextTick, ref } from 'vue'

import { useNotificationStore } from '~/common/notifications/useNotifications'
import { fetchAdminBookingForm } from '../../booking-crud/api/booking-crud.api'
import { fetchAdminUserInfo } from '../../users/api/users.api'
import contractDocumentCss from '../assets/booking-contract-document.css?inline'

const ONE_DAY_IN_MS = 1000 * 60 * 60 * 24
const PLACEHOLDER = '_______________'

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return PLACEHOLDER
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return PLACEHOLDER
  }

  return new Intl.DateTimeFormat('ru-RU').format(date)
}

function normalizeText(value: string | null | undefined) {
  return value?.trim() || PLACEHOLDER
}

function getRentalDays(startDate: string, endDate: string) {
  const parsedStartDate = new Date(startDate)
  const parsedEndDate = new Date(endDate)

  if (Number.isNaN(parsedStartDate.getTime()) || Number.isNaN(parsedEndDate.getTime())) {
    return 1
  }

  return Math.max(1, Math.ceil((parsedEndDate.getTime() - parsedStartDate.getTime()) / ONE_DAY_IN_MS))
}

function buildRenter(row: AdminBookingTableRowResponse, user: AdminUserInfoValue | null): BookingContractDocumentParty {
  return {
    fullName: normalizeText(user?.fullName || row.userFullName),
    phone: normalizeText(user?.phone || row.phone),
    passportSeries: normalizeText(user?.passportSeries),
    passportNumber: normalizeText(user?.passportNumber),
    passportIssuedBy: normalizeText(user?.passportIssuedBy),
    passportIssuedAt: formatDate(user?.passportIssuedAt),
    address: normalizeText(user?.address)
  }
}

function buildContractDocument(
  row: AdminBookingTableRowResponse,
  booking: AdminBookingFormValue,
  user: AdminUserInfoValue | null
): BookingContractDocumentData {
  const rentalDays = getRentalDays(booking.startDate, booking.endDate)

  return {
    bookingId: row.id,
    contractNumber: row.id.slice(0, 8).toUpperCase(),
    createdAtLabel: formatDateTime(row.createdAt),
    transferAddress: row.type === 'Delivery'
      ? normalizeText(row.deliveryAddress)
      : normalizeText(row.pickupPointLabel),
    renter: buildRenter(row, user),
    rentalDays,
    totalCost: booking.totalCost,
    totalDeposit: booking.deposit,
    items: booking.items.map(item => ({
      productId: item.productId,
      productName: item.productName,
      inventoryNumber: item.productSKU.trim() || PLACEHOLDER,
      quantity: item.quantity,
      estimatedValue: null,
      deposit: item.deposit * rentalDays * item.quantity,
      rentalDays,
      dailyPrice: item.dailyPrice,
      totalPrice: item.dailyPrice * rentalDays * item.quantity
    }))
  }
}

function prepareClonedDocument(clonedDocument: Document) {
  for (const styleNode of clonedDocument.querySelectorAll('style, link[rel="stylesheet"]')) {
    styleNode.remove()
  }

  const style = clonedDocument.createElement('style')
  style.textContent = `
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
    }

    ${contractDocumentCss}
  `

  clonedDocument.head.append(style)
}

export function useBookingContractPdf() {
  const notifications = useNotificationStore()

  const contractRootRef = ref<HTMLElement | null>(null)
  const activeContractDocument = ref<BookingContractDocumentData | null>(null)
  const generatingBookingId = ref<string | null>(null)

  const bookingCache = new Map<string, AdminBookingFormValue>()
  const userCache = new Map<string, AdminUserInfoValue | null>()

  async function getBooking(bookingId: string) {
    const cachedBooking = bookingCache.get(bookingId)

    if (cachedBooking) {
      return cachedBooking
    }

    const response = await fetchAdminBookingForm(bookingId)

    if (!response.booking) {
      throw new Error('Не удалось загрузить бронь для договора.')
    }

    bookingCache.set(bookingId, response.booking)
    return response.booking
  }

  async function getUser(userId: string | null) {
    if (!userId) {
      return null
    }

    if (userCache.has(userId)) {
      return userCache.get(userId) ?? null
    }

    try {
      const response = await fetchAdminUserInfo(userId)
      userCache.set(userId, response.user)
      return response.user
    } catch {
      userCache.set(userId, null)
      return null
    }
  }

  async function generateContractPdf(row: AdminBookingTableRowResponse) {
    if (generatingBookingId.value) {
      return
    }

    generatingBookingId.value = row.id

    try {
      const [booking, user] = await Promise.all([
        getBooking(row.id),
        getUser(row.userId)
      ])

      activeContractDocument.value = buildContractDocument(row, booking, user)
      await nextTick()

      if (!contractRootRef.value) {
        throw new Error('HTML-шаблон договора не был подготовлен.')
      }

      const html2pdfModule = await import('html2pdf.js')
      const html2pdf = html2pdfModule.default as () => {
        set: (options: Record<string, unknown>) => {
          from: (element: HTMLElement) => {
            save: () => Promise<void>
          }
        }
      }

      await html2pdf()
        .set({
          margin: 8,
          filename: `dogovor-arendy-${row.id.slice(0, 8)}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            onclone: (clonedDocument: Document) => {
              prepareClonedDocument(clonedDocument)
            }
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait'
          },
          pagebreak: {
            mode: ['css', 'legacy']
          }
        })
        .from(contractRootRef.value)
        .save()
    } catch (error) {
      notifications.error(
        'Не удалось сформировать договор',
        error instanceof Error ? error.message : 'Попробуйте еще раз.'
      )
    } finally {
      generatingBookingId.value = null
    }
  }

  return {
    contractRootRef,
    activeContractDocument,
    generatingBookingId,
    generateContractPdf
  }
}
