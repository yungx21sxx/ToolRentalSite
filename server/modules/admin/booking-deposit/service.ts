import type { BookingDeposit, BookingDepositResponse } from '#shared/types/admin/response/booking-deposit.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { writeActivityLog } from '#server/modules/admin/activity-log/service'
import { prisma } from '#server/shared/prisma'

const userNameSelect = {
  name: true,
  surname: true,
  patronymic: true
} satisfies Prisma.UserSelect

const depositSelect = {
  id: true,
  acceptedAmount: true,
  returnedAmount: true,
  acceptedAt: true,
  returnedAt: true,
  comment: true,
  createdBy: {
    select: userNameSelect
  },
  returnedBy: {
    select: userNameSelect
  },
  items: {
    select: {
      productId: true,
      productName: true,
      quantity: true,
      amount: true
    }
  }
} satisfies Prisma.DepositSelect

type DepositRow = Prisma.DepositGetPayload<{ select: typeof depositSelect }>

function mapDeposit(row: DepositRow): BookingDeposit {
  return {
    id: row.id,
    acceptedAmount: row.acceptedAmount,
    returnedAmount: row.returnedAmount,
    acceptedAt: row.acceptedAt.toISOString(),
    returnedAt: row.returnedAt?.toISOString() ?? null,
    comment: row.comment,
    actorName: row.createdBy
      ? buildActorName(row.createdBy.name, row.createdBy.surname, row.createdBy.patronymic) || null
      : null,
    returnedByName: row.returnedBy
      ? buildActorName(row.returnedBy.name, row.returnedBy.surname, row.returnedBy.patronymic) || null
      : null,
    items: row.items.map(item => ({
      productId: item.productId ?? '',
      productName: item.productName,
      quantity: item.quantity,
      amount: item.amount
    }))
  }
}

function buildActorName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function formatMoney(value: number) {
  return `${new Intl.NumberFormat('ru-RU').format(value)} ₽`
}

async function resolveActorId(tx: Prisma.TransactionClient, actorId: string | null) {
  if (!actorId) {
    return null
  }

  const actor = await tx.user.findUnique({
    where: { id: actorId },
    select: { id: true }
  })

  return actor?.id ?? null
}

export async function getBookingDeposit(bookingId: string): Promise<BookingDepositResponse> {
  const deposit = await prisma.deposit.findFirst({
    where: { bookingId },
    orderBy: { acceptedAt: 'desc' },
    select: depositSelect
  })

  return {
    deposit: deposit ? mapDeposit(deposit) : null
  }
}

function normalizeAmount(amount: number) {
  if (!Number.isFinite(amount) || amount < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Залог должен быть больше нуля.'
    })
  }

  return Math.floor(amount)
}

export async function recordBookingDeposit(
  tx: Prisma.TransactionClient,
  input: {
    bookingId: string
    actorId: string | null
    amount: number
    label: string
    comment?: string | null
    items: Array<{
      productId: string
      productName: string
      quantity: number
      amount: number
    }>
  }
) {
  const acceptedAmount = normalizeAmount(input.amount)
  const existing = await tx.deposit.findFirst({
    where: {
      bookingId: input.bookingId,
      returnedAt: null
    },
    select: { id: true }
  })

  if (existing) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Залог по этой брони уже принят.'
    })
  }

  if (!input.items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'В брони нет товаров для залога.'
    })
  }

  const createdById = await resolveActorId(tx, input.actorId)
  const deposit = await tx.deposit.create({
    data: {
      bookingId: input.bookingId,
      acceptedAmount,
      acceptedAt: new Date(),
      comment: input.comment?.trim() || null,
      createdById,
      items: {
        create: input.items
      }
    },
    select: depositSelect
  })

  await writeActivityLog(tx, {
    actorId: input.actorId,
    action: 'Create',
    entityType: 'Booking',
    entityId: input.bookingId,
    entityLabel: input.label,
    summary: `Принят залог ${formatMoney(acceptedAmount)}`
  })

  return mapDeposit(deposit)
}

export async function acceptBookingDeposit(bookingId: string, actorId: string | null, amount: number) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: {
        customerName: true,
        customerPhone: true,
        items: {
          select: {
            productId: true,
            quantity: true,
            product: {
              select: {
                name: true,
                deposit: true
              }
            }
          }
        }
      }
    })

    if (!booking) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Бронь не найдена.'
      })
    }

    return recordBookingDeposit(tx, {
      bookingId,
      actorId,
      amount,
      label: booking.customerName || booking.customerPhone || bookingId,
      items: booking.items.map(item => ({
        productId: item.productId,
        productName: item.product.name,
        quantity: item.quantity,
        amount: item.product.deposit * item.quantity
      }))
    })
  })
}

export async function markBookingDepositReturned(
  tx: Prisma.TransactionClient,
  input: {
    bookingId: string
    actorId: string | null
    label: string
    amount?: number
    comment?: string | null
  }
) {
  const deposit = await tx.deposit.findFirst({
    where: {
      bookingId: input.bookingId,
      returnedAt: null
    },
    select: { id: true, acceptedAmount: true }
  })

  if (!deposit) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Залог по этой брони не принят.'
    })
  }

  const returnedAmount = input.amount === undefined
    ? deposit.acceptedAmount
    : normalizeAmount(input.amount)
  const returnedById = await resolveActorId(tx, input.actorId)
  const updated = await tx.deposit.update({
    where: { id: deposit.id },
    data: {
      returnedAmount,
      returnedAt: new Date(),
      comment: input.comment === undefined ? undefined : input.comment,
      returnedById
    },
    select: depositSelect
  })

  await writeActivityLog(tx, {
    actorId: input.actorId,
    action: 'Update',
    entityType: 'Booking',
    entityId: input.bookingId,
    entityLabel: input.label,
    summary: `Возвращён залог ${formatMoney(returnedAmount)}`
  })

  return mapDeposit(updated)
}

export async function setBookingDepositComment(
  tx: Prisma.TransactionClient,
  bookingId: string,
  comment: string | null
) {
  const deposit = await tx.deposit.findFirst({
    where: { bookingId },
    orderBy: { acceptedAt: 'desc' },
    select: { id: true }
  })

  if (!deposit) {
    return false
  }

  await tx.deposit.update({
    where: { id: deposit.id },
    data: { comment }
  })

  return true
}

export async function returnBookingDeposit(bookingId: string, actorId: string | null) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: { customerName: true, customerPhone: true }
    })

    return markBookingDepositReturned(tx, {
      bookingId,
      actorId,
      label: booking?.customerName || booking?.customerPhone || bookingId
    })
  })
}
