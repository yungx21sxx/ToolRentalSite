import type { BookingListResponse } from './types.js'
import { fetchRentPage } from '../api.js'
import { bookingStatusCompare, rentalPointsCompare } from '../consts.js'
import { prisma } from '../prisma.js'
import { loadExternalIdAliases } from '../remove-duplicate/catalog.js'

type RentBooking = BookingListResponse['data'][number]
type BookingStatusName
  = | 'SiteRequest'
    | 'InProgress'
    | 'Booked'
    | 'Cancelled'
    | 'Closed'
    | 'Overdue'

const rentalPointIdByExternalId = new Map(
  rentalPointsCompare.map(point => [point.externalId, point.ourId])
)

const bookingStatusByExternalId = new Map(
  bookingStatusCompare.map(status => [status.externalId, status.statusEnum])
)

const knownStatuses = new Set<BookingStatusName>([
  'SiteRequest',
  'InProgress',
  'Booked',
  'Cancelled',
  'Closed',
  'Overdue'
])
const userIdByExternalId = new Map<number, string>()

function toInt(value: unknown) {
  const number = Number(value)
  if (!Number.isFinite(number))
    return 0
  return Math.round(number)
}

function toDate(value: string | undefined | null) {
  if (!value)
    return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return null
  return date
}

function textOrNull(value: unknown) {
  if (typeof value !== 'string')
    return null
  const text = value.trim()
  return text || null
}

function phonesOf(human: RentBooking['human'] | null | undefined) {
  return (human?.contacts ?? [])
    .map(contact => contact.value?.trim())
    .filter((value): value is string => Boolean(value))
}

function customerNameOf(human: RentBooking['human'] | null | undefined) {
  const person = human?.human
  const parts = [person?.surname, person?.name, person?.patro]
    .map(part => part?.trim())
    .filter((part): part is string => Boolean(part))

  if (parts.length)
    return parts.join(' ')
  return textOrNull(person?.fio) ?? textOrNull(person?.short_fio)
}

function mapStatus(externalId: number): BookingStatusName | null {
  const status = bookingStatusByExternalId.get(externalId)
  if (!status || !knownStatuses.has(status as BookingStatusName))
    return null
  return status as BookingStatusName
}

async function loadRentalPointIds() {
  const rentalPoints = await prisma.rentalPoint.findMany({
    where: { id: { in: rentalPointsCompare.map(point => point.ourId) } },
    select: { id: true }
  })
  const rentalPointIds = new Set(rentalPoints.map(point => point.id))

  const missing = rentalPointsCompare
    .filter(point => !rentalPointIds.has(point.ourId))
    .map(point => `${point.ourId} (external ${point.externalId})`)

  if (missing.length) {
    throw new Error(`Rental points not found: ${missing.join(', ')}`)
  }

  return rentalPointIds
}

async function loadProductIds() {
  const products = await prisma.product.findMany({
    where: { externalId: { not: null } },
    select: { id: true, externalId: true }
  })
  const productIdByExternalId = new Map(
    products
      .filter(product => product.externalId != null)
      .map(product => [product.externalId as number, product.id])
  )
  const aliases = await loadExternalIdAliases()

  for (const [externalId, productId] of aliases) {
    if (!productIdByExternalId.has(externalId)) {
      productIdByExternalId.set(externalId, productId)
    }
  }

  return productIdByExternalId
}

function profileOf(human: NonNullable<RentBooking['human']>) {
  const person = human.human
  return {
    name: textOrNull(person?.name) ?? textOrNull(person?.fio) ?? 'Клиент',
    surname: textOrNull(person?.surname),
    patronymic: textOrNull(person?.patro),
    address: textOrNull(human.address),
    comment: textOrNull(human.comment),
    clientType: human.is_legal_entity ? 'Legal' as const : 'Individual' as const
  }
}

async function refreshClient(
  userId: string,
  human: NonNullable<RentBooking['human']>,
  externalId?: number
) {
  const phone = phonesOf(human)[0]
  const data = {
    ...profileOf(human),
    ...(externalId != null ? { externalId } : {}),
    ...(phone ? { phone } : {})
  }

  try {
    await prisma.user.update({ where: { id: userId }, data })
  } catch (error) {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: {
          ...profileOf(human),
          ...(externalId != null ? { externalId } : {})
        }
      })
    } catch {
      console.warn(`Human ${human.id}: profile was not updated`)
      console.error(error)
    }
  }
}

async function findOrCreateClient(human: RentBooking['human'] | null | undefined) {
  if (!human?.id)
    return null

  const cachedId = userIdByExternalId.get(human.id)
  if (cachedId)
    return cachedId

  const phones = phonesOf(human)
  const byExternalId = await prisma.user.findUnique({
    where: { externalId: human.id },
    select: { id: true }
  })

  if (byExternalId) {
    await refreshClient(byExternalId.id, human)
    userIdByExternalId.set(human.id, byExternalId.id)
    return byExternalId.id
  }

  const byPhone = phones.length
    ? await prisma.user.findFirst({
        where: { phone: { in: phones } },
        select: { id: true, externalId: true }
      })
    : null

  if (byPhone) {
    const externalId = byPhone.externalId == null ? human.id : undefined
    if (byPhone.externalId != null && byPhone.externalId !== human.id) {
      console.warn(`Human ${human.id}: linked existing user by phone, externalId stays ${byPhone.externalId}`)
    }

    await refreshClient(byPhone.id, human, externalId)
    userIdByExternalId.set(human.id, byPhone.id)
    return byPhone.id
  }

  const phone = phones[0]
  if (!phone)
    return null

  const person = human.human
  try {
    const created = await prisma.user.create({
      data: {
        externalId: human.id,
        name: textOrNull(person?.name) ?? textOrNull(person?.fio) ?? 'Клиент',
        surname: textOrNull(person?.surname),
        patronymic: textOrNull(person?.patro),
        phone,
        address: textOrNull(human.address),
        comment: textOrNull(human.comment),
        clientType: human.is_legal_entity ? 'Legal' : 'Individual',
        source: 'Manual',
        role: 'User'
      },
      select: { id: true }
    })

    userIdByExternalId.set(human.id, created.id)
    return created.id
  } catch (error) {
    const raced = await prisma.user.findFirst({
      where: {
        OR: [
          { externalId: human.id },
          { phone }
        ]
      },
      select: { id: true, externalId: true }
    })

    if (!raced) {
      console.warn(`Human ${human.id}: user was not created`)
      console.error(error)
      return null
    }

    if (raced.externalId != null && raced.externalId !== human.id) {
      console.warn(`Human ${human.id}: linked existing user by phone, externalId stays ${raced.externalId}`)
    }

    await refreshClient(raced.id, human, raced.externalId == null ? human.id : undefined)
    userIdByExternalId.set(human.id, raced.id)
    return raced.id
  }
}

function bookingItemsOf(
  rent: RentBooking,
  productIdByExternalId: Map<number, string>
) {
  const quantityByProductId = new Map<string, number>()

  for (const line of rent.inventories ?? []) {
    const productId = productIdByExternalId.get(line.inventory_id)
    if (!productId) {
      console.warn(`Booking ${rent.id}: product not found (${line.inventory_id})`)
      continue
    }

    const quantity = Math.max(1, toInt(line.count) || 1)
    quantityByProductId.set(productId, (quantityByProductId.get(productId) ?? 0) + quantity)
  }

  return [...quantityByProductId.entries()].map(([productId, quantity]) => ({
    productId,
    quantity
  }))
}

function extraServicesOf(rent: RentBooking) {
  return (rent.additional_services ?? [])
    .filter(service => textOrNull(service.additional_service?.title))
    .map(service => ({
      name: service.additional_service.title,
      price: toInt(service.additional_service.price)
    }))
}

async function importRent(
  rent: RentBooking,
  rentalPointIds: Set<string>,
  productIdByExternalId: Map<number, string>,
  updateOnly = false
) {
  const rentalPointId = rentalPointIdByExternalId.get(rent.open_point?.id)
  if (!rentalPointId || !rentalPointIds.has(rentalPointId)) {
    console.warn(`Skip ${rent.id}: rental point not mapped (${rent.open_point?.id})`)
    return 'skipped' as const
  }

  const status = mapStatus(rent.rent_state?.id)
  if (!status) {
    console.warn(`Skip ${rent.id}: status not mapped (${rent.rent_state?.id})`)
    return 'skipped' as const
  }

  const startDate = toDate(rent.time_start)
  const endDate = toDate(rent.time_end)
  if (!startDate || !endDate) {
    console.warn(`Skip ${rent.id}: invalid dates`)
    return 'skipped' as const
  }

  const clientId = await findOrCreateClient(rent.human)
  const phone = phonesOf(rent.human)[0] ?? null
  const items = bookingItemsOf(rent, productIdByExternalId)
  const extraServices = extraServicesOf(rent)
  const existing = await prisma.booking.findUnique({
    where: { externalId: rent.id },
    select: { id: true }
  })

  if (updateOnly && !existing)
    return 'skipped' as const

  const data = {
    startDate,
    endDate,
    closeDate: toDate(rent.time_fact_end),
    clientId,
    pickupPointId: rentalPointId,
    saleAmount: toInt(rent.sum_discount),
    status,
    type: 'SelfPickup' as const,
    deposit: toInt(rent.deposit?.sum ?? rent.sum_deposit),
    totalCost: toInt(rent.sum),
    saleTotalCost: toInt(rent.sum_real),
    createdAt: toDate(rent.created_at) ?? new Date(),
    updatedAt: toDate(rent.updated_at) ?? new Date(),
    comment: textOrNull(rent.comment),
    customerName: customerNameOf(rent.human),
    customerPhone: phone
  }

  await prisma.$transaction(async (tx) => {
    const booking = existing
      ? await tx.booking.update({
          where: { id: existing.id },
          data
        })
      : await tx.booking.create({
          data: {
            ...data,
            externalId: rent.id
          }
        })

    await tx.bookingItem.deleteMany({ where: { bookingId: booking.id } })

    if (items.length) {
      await tx.bookingItem.createMany({
        data: items.map(item => ({
          bookingId: booking.id,
          productId: item.productId,
          quantity: item.quantity
        }))
      })
    }

    const extraServiceLinks = []

    for (const service of extraServices) {
      const saved = await tx.extraService.upsert({
        where: { name: service.name },
        update: { price: service.price },
        create: { name: service.name, price: service.price },
        select: { id: true }
      })

      extraServiceLinks.push({ id: saved.id })
    }

    await tx.booking.update({
      where: { id: booking.id },
      data: {
        extraServices: {
          set: extraServiceLinks
        }
      }
    })
  })

  return existing ? 'updated' as const : 'created' as const
}

async function importBookings() {
  const rentalPointIds = await loadRentalPointIds()
  const productIdByExternalId = await loadProductIds()

  const firstPage = await fetchRentPage({ page: 1, per_page: 100 })
  const lastPage = Math.max(1, firstPage.meta.last_page || 1)
  let created = 0
  let updated = 0
  let skipped = 0
  let failed = 0

  console.log(`Importing rents: ${firstPage.meta.total ?? '?'} items, ${lastPage} pages`)

  for (let page = 1; page <= lastPage; page++) {
    const response = page === 1
      ? firstPage
      : await fetchRentPage({ page, per_page: 100 })

    console.log(`Importing page ${page}/${lastPage} (${response.data.length} bookings)`)

    for (const rent of response.data) {
      try {
        const result = await importRent(rent, rentalPointIds, productIdByExternalId)
        if (result === 'created')
          created++
        else if (result === 'updated')
          updated++
        else skipped++
      } catch (error) {
        failed++
        console.error(`Failed ${rent.id}`)
        console.error(error)
      }
    }
  }

  console.log(`Done. created=${created}, updated=${updated}, skipped=${skipped}, failed=${failed}`)
}

async function actualizeBookingsByExternalId() {
  const rentalPointIds = await loadRentalPointIds()
  const productIdByExternalId = await loadProductIds()
  const existingBookings = await prisma.booking.findMany({
    where: { externalId: { not: null } },
    select: { externalId: true }
  })
  const externalIds = new Set(
    existingBookings
      .map(booking => booking.externalId)
      .filter((externalId): externalId is number => externalId != null)
  )

  const firstPage = await fetchRentPage({ page: 1, per_page: 100 })
  const lastPage = Math.max(1, firstPage.meta.last_page || 1)
  let updated = 0
  let missing = 0
  let skipped = 0
  let failed = 0

  console.log(`Actualizing rents by externalId: ${externalIds.size} local, ${lastPage} pages`)

  for (let page = 1; page <= lastPage; page++) {
    const response = page === 1
      ? firstPage
      : await fetchRentPage({ page, per_page: 100 })

    console.log(`Actualizing page ${page}/${lastPage} (${response.data.length} bookings)`)

    for (const rent of response.data) {
      if (!externalIds.has(rent.id)) {
        missing++
        continue
      }

      try {
        const result = await importRent(rent, rentalPointIds, productIdByExternalId, true)
        if (result === 'updated')
          updated++
        else skipped++
      } catch (error) {
        failed++
        console.error(`Failed ${rent.id}`)
        console.error(error)
      }
    }
  }

  console.log(`Done. updated=${updated}, missing=${missing}, skipped=${skipped}, failed=${failed}`)
}

const run = process.argv.includes('actualize')
  ? actualizeBookingsByExternalId
  : importBookings

run()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
