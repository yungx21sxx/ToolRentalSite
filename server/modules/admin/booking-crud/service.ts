import type {
  NormalizedAdminBookingPayload,
  NormalizedAdminEditBookingPayload
} from '#server/modules/admin/booking-crud/types'
import type { BookingStatus as SharedBookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFormResponse,
  AdminBookingSubCategoryOption,
  AdminBookingUpsertResponse
} from '#shared/types/admin/booking-crud'
import type { BookingStatus as PrismaBookingStatus } from '../../../../prisma/generated/client'
import { formatActivityStatusChange, writeActivityLog } from '#server/modules/admin/activity-log/service'
import { markBookingDepositReturned, recordBookingDeposit, setBookingDepositComment } from '#server/modules/admin/booking-deposit/service'
import { calculateDeliveryCost } from '#server/modules/ymaps/service'
import { prisma } from '#server/shared/prisma'

import { BookingStatus } from '#shared/enums/bookings'
import { getOrderTypeLabel } from '#shared/orders/status'

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

function formatDateForInput(value: Date | null) {
  return value ? value.toISOString() : null
}

async function loadFormOptions() {
  const [subCategories, rentalPoints, extraServices] = await Promise.all([
    prisma.subCategory.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: [
        {
          category: {
            name: 'asc'
          }
        },
        {
          name: 'asc'
        }
      ]
    }),
    prisma.rentalPoint.findMany({
      select: {
        id: true,
        label: true,
        address: true
      },
      orderBy: {
        label: 'asc'
      }
    }),
    prisma.extraService.findMany({
      select: {
        id: true,
        name: true,
        price: true
      },
      orderBy: {
        name: 'asc'
      }
    })
  ])

  return {
    subCategories: subCategories.map<AdminBookingSubCategoryOption>(subCategory => ({
      value: subCategory.id,
      label: `${subCategory.category.name} / ${subCategory.name}`,
      name: subCategory.name,
      slug: subCategory.slug,
      categoryId: subCategory.category.id,
      categoryName: subCategory.category.name,
      categorySlug: subCategory.category.slug
    })),
    rentalPoints: rentalPoints.map(rentalPoint => ({
      value: rentalPoint.id,
      label: rentalPoint.label,
      address: rentalPoint.address
    })),
    extraServices: extraServices.map(service => ({
      id: service.id,
      name: service.name,
      price: service.price,
      label: `${service.name} — ${service.price} ₽`
    }))
  }
}

async function resolveBookingClientData(payload: NormalizedAdminBookingPayload) {
  if (!payload.clientId) {
    return {
      clientId: null,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail
    }
  }

  const client = await prisma.user.findUnique({
    where: {
      id: payload.clientId
    },
    select: {
      id: true,
      name: true,
      surname: true,
      patronymic: true,
      phone: true,
      email: true
    }
  })

  if (!client) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пользователь не найден.'
    })
  }

  return {
    clientId: client.id,
    customerName: payload.customerName ?? buildFullName(client.name, client.surname, client.patronymic),
    customerPhone: payload.customerPhone ?? client.phone,
    customerEmail: payload.customerEmail ?? client.email
  }
}

async function resolveProductsForBooking(payload: NormalizedAdminBookingPayload) {
  const productIds = payload.items.map(item => item.productId)
  const products = await prisma.product.findMany({
    where: {
      id: {
        in: productIds
      }
    },
    select: {
      id: true,
      name: true,
      dailyPrice: true,
      deposit: true,
      availableIn: {
        where: {
          isActive: true
        },
        select: {
          stockQuantity: true
        }
      }
    }
  })

  const productMap = new Map(products.map(product => [product.id, product]))

  if (productMap.size !== productIds.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Один или несколько выбранных товаров не найдены.'
    })
  }

  payload.items.forEach((item) => {
    const product = productMap.get(item.productId)

    if (!product || !product.availableIn.length) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Некоторые товары сейчас недоступны.'
      })
    }

    const totalAvailableQuantity = product.availableIn.reduce((total, point) => {
      return total + point.stockQuantity
    }, 0)

    if (item.quantity > totalAvailableQuantity) {
      throw createError({
        statusCode: 400,
        statusMessage: `Недостаточно остатка для товара "${product.name}".`
      })
    }
  })

  return productMap
}

async function resolveBookingDelivery(
  payload: NormalizedAdminBookingPayload,
  bookingId?: string
) {
  if (payload.orderType !== 'delivery') {
    const pickupPointId = payload.pickupPointId

    if (!pickupPointId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не удалось определить пункт выдачи для брони.'
      })
    }

    return {
      pickupPointId,
      deliveryAddress: null,
      deliveryCost: 0
    }
  }

  if (payload.deliveryLongitude !== null && payload.deliveryLatitude !== null) {
    const quote = await calculateDeliveryCost({
      longitude: payload.deliveryLongitude,
      latitude: payload.deliveryLatitude
    })

    return {
      pickupPointId: quote.rentalPointId,
      deliveryAddress: payload.deliveryAddress,
      deliveryCost: payload.deliveryCost
    }
  }

  if (!bookingId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Укажите адрес доставки.'
    })
  }

  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: bookingId
    },
    select: {
      pickupPointId: true
    }
  })

  if (!existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }

  return {
    pickupPointId: existingBooking.pickupPointId,
    deliveryAddress: payload.deliveryAddress,
    deliveryCost: payload.deliveryCost
  }
}

async function validateBookingTarget(
  pickupPointId: string,
  bookingId?: string
) {
  const [rentalPoint, existingBooking] = await Promise.all([
    prisma.rentalPoint.findUnique({
      where: {
        id: pickupPointId
      },
      select: {
        id: true
      }
    }),
    bookingId
      ? prisma.booking.findUnique({
          where: {
            id: bookingId
          },
          select: {
            id: true
          }
        })
      : Promise.resolve(null)
  ])

  if (!rentalPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт выдачи не найден.'
    })
  }

  if (bookingId && !existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }
}

function buildBookingItems(payload: NormalizedAdminBookingPayload) {
  return payload.items.map(item => ({
    productId: item.productId,
    quantity: item.quantity
  }))
}

async function resolveExtraServiceIds(
  services: Array<{ name: string, price: number }>
) {
  const ids: string[] = []
  const seenNames = new Set<string>()

  for (const service of services) {
    const name = service.name.trim()

    if (!name || seenNames.has(name)) {
      continue
    }

    seenNames.add(name)

    const saved = await prisma.extraService.upsert({
      where: {
        name
      },
      update: {
        price: service.price
      },
      create: {
        name,
        price: service.price
      },
      select: {
        id: true
      }
    })

    ids.push(saved.id)
  }

  return ids.map(id => ({ id }))
}

async function resolveAdministratedByIdForCreate(
  payload: NormalizedAdminBookingPayload,
  sessionUserId: string | null
) {
  if (payload.status !== BookingStatus.InProgress) {
    return null
  }

  if (!sessionUserId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Не удалось определить администратора для активной брони.'
    })
  }

  return sessionUserId
}

async function resolveAdministratedByIdForUpdate(
  payload: NormalizedAdminEditBookingPayload,
  sessionUserId: string | null
) {
  if (payload.status === BookingStatus.InProgress) {
    if (!sessionUserId) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Не удалось определить администратора для активной брони.'
      })
    }

    return sessionUserId
  }

  if (payload.status === BookingStatus.Cancelled) {
    return null
  }

  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: payload.id
    },
    select: {
      administratedById: true
    }
  })

  if (!existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена.'
    })
  }

  return existingBooking.administratedById
}

export async function getAdminBookingFormData(bookingId?: string): Promise<AdminBookingFormResponse> {
  const options = await loadFormOptions()

  if (!bookingId) {
    return {
      booking: null,
      ...options
    }
  }

  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      closeDate: true,
      type: true,
      deliveryAddress: true,
      deliveryCost: true,
      pickupPointId: true,
      status: true,
      saleAmount: true,
      totalCost: true,
      saleTotalCost: true,
      deposit: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      comment: true,
      extraServices: {
        select: {
          id: true,
          name: true,
          price: true
        },
        orderBy: {
          name: 'asc'
        }
      },
      client: {
        select: {
          id: true,
          name: true,
          surname: true,
          patronymic: true
        }
      },
      items: {
        select: {
          productId: true,
          quantity: true,
          product: {
            select: {
              name: true,
              SKU: true,
              photo: true,
              dailyPrice: true,
              deposit: true,
              availableIn: {
                where: {
                  isActive: true
                },
                select: {
                  rentalPointId: true,
                  stockQuantity: true
                }
              }
            }
          }
        },
        orderBy: {
          product: {
            name: 'asc'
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

  return {
    booking: {
      id: booking.id,
      startDate: formatDateForInput(booking.startDate) ?? '',
      endDate: formatDateForInput(booking.endDate) ?? '',
      closeDate: formatDateForInput(booking.closeDate),
      orderType: booking.type === 'Delivery' ? 'delivery' : 'self-pickup',
      pickupPointId: booking.pickupPointId,
      deliveryAddress: booking.deliveryAddress ?? null,
      deliveryCost: booking.deliveryCost,
      status: booking.status as SharedBookingStatus,
      clientId: booking.client?.id ?? null,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerEmail: booking.customerEmail,
      comment: booking.comment,
      saleAmount: booking.saleAmount,
      totalCost: booking.totalCost,
      saleTotalCost: booking.saleTotalCost,
      deposit: booking.deposit,
      extraServices: booking.extraServices.map(service => ({
        id: service.id,
        name: service.name,
        price: service.price
      })),
      user: booking.client
        ? {
            id: booking.client.id,
            fullName: buildFullName(
              booking.client.name,
              booking.client.surname,
              booking.client.patronymic
            )
          }
        : null,
      items: booking.items.map(item => ({
        productId: item.productId,
        productName: item.product.name,
        productSKU: item.product.SKU ?? '',
        productPhoto: item.product.photo,
        availableQuantity: item.product.availableIn.reduce((total, point) => {
          if (booking.pickupPointId && point.rentalPointId !== booking.pickupPointId) {
            return total
          }

          return total + point.stockQuantity
        }, 0),
        quantity: item.quantity,
        dailyPrice: item.product.dailyPrice,
        deposit: item.product.deposit
      }))
    },
    ...options
  }
}

function sameBookingItems(
  current: Array<{ productId: string, quantity: number }>,
  next: Array<{ productId: string, quantity: number }>
) {
  const key = (items: Array<{ productId: string, quantity: number }>) => {
    return items
      .map(item => `${item.productId}:${item.quantity}`)
      .sort()
      .join('|')
  }

  return key(current) === key(next)
}

function depositItemsFromPayload(
  payload: NormalizedAdminBookingPayload,
  productMap: Awaited<ReturnType<typeof resolveProductsForBooking>>
) {
  return payload.items.map((item) => {
    const product = productMap.get(item.productId)

    return {
      productId: item.productId,
      productName: product?.name || 'Товар',
      quantity: item.quantity,
      amount: (product?.deposit ?? 0) * item.quantity
    }
  })
}

export async function createAdminBooking(
  payload: NormalizedAdminBookingPayload,
  sessionUserId: string | null
): Promise<AdminBookingUpsertResponse> {
  const delivery = await resolveBookingDelivery(payload)

  await validateBookingTarget(delivery.pickupPointId)

  const extraServices = await resolveExtraServiceIds(payload.extraServices)
  const [clientData, productMap, administratedById] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload),
    resolveAdministratedByIdForCreate(payload, sessionUserId)
  ])

  const bookingLabel = clientData.customerName || clientData.customerPhone || 'Аренда'

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        startDate: payload.parsedStartDate,
        endDate: payload.parsedEndDate,
        closeDate: payload.parsedCloseDate,
        pickupPointId: delivery.pickupPointId,
        status: payload.status as PrismaBookingStatus,
        type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
        deliveryAddress: delivery.deliveryAddress,
        deliveryCost: delivery.deliveryCost,
        administratedById,
        clientId: clientData.clientId,
        customerName: clientData.customerName,
        customerPhone: clientData.customerPhone,
        customerEmail: clientData.customerEmail,
        comment: payload.comment,
        saleAmount: payload.saleAmount,
        totalCost: payload.totalCost,
        saleTotalCost: payload.saleTotalCost,
        deposit: payload.deposit,
        extraServices: {
          connect: extraServices
        },
        items: {
          create: buildBookingItems(payload)
        }
      },
      select: {
        id: true
      }
    })

    await writeActivityLog(tx, {
      actorId: sessionUserId,
      action: 'Create',
      entityType: 'Booking',
      entityId: created.id,
      entityLabel: bookingLabel,
      summary: `Создана аренда «${bookingLabel}»`
    })

    if (payload.status === BookingStatus.InProgress) {
      await recordBookingDeposit(tx, {
        bookingId: created.id,
        actorId: sessionUserId,
        amount: payload.deposit,
        label: bookingLabel,
        items: depositItemsFromPayload(payload, productMap)
      })
    }

    return created
  })

  return {
    id: booking.id
  }
}

function formatLogDate(value: Date | null | undefined) {
  if (!value) {
    return '—'
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(value)
}

function formatLogMoney(value: number) {
  return `${new Intl.NumberFormat('ru-RU').format(value)} ₽`
}

function textValue(value: string | null | undefined) {
  return value?.trim() || '—'
}

function sameDate(left: Date | null | undefined, right: Date | null | undefined) {
  if (!left && !right) {
    return true
  }

  if (!left || !right) {
    return false
  }

  return left.getTime() === right.getTime()
}

function addFieldChange(changes: string[], label: string, from: string, to: string) {
  if (from === to) {
    return
  }

  changes.push(label)
}

function describeBookingLines(lines: string[]) {
  return [...lines].sort((left, right) => left.localeCompare(right, 'ru')).join(', ') || '—'
}

export async function updateAdminBooking(
  payload: NormalizedAdminEditBookingPayload,
  sessionUserId: string | null
): Promise<AdminBookingUpsertResponse> {
  const delivery = await resolveBookingDelivery(payload, payload.id)

  await validateBookingTarget(delivery.pickupPointId, payload.id)

  const extraServices = await resolveExtraServiceIds(payload.extraServices)
  const [clientData, productMap, administratedById] = await Promise.all([
    resolveBookingClientData(payload),
    resolveProductsForBooking(payload),
    resolveAdministratedByIdForUpdate(payload, sessionUserId)
  ])

  const bookingLabel = clientData.customerName || clientData.customerPhone || payload.id
  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: payload.id
    },
    select: {
      status: true,
      items: {
        select: {
          productId: true,
          quantity: true
        }
      }
    }
  })
  const openDeposit = await prisma.deposit.findFirst({
    where: {
      bookingId: payload.id,
      returnedAt: null
    },
    select: {
      id: true
    }
  })
  const entersInProgress = payload.status === BookingStatus.InProgress
    && existingBooking?.status !== BookingStatus.InProgress
  const shouldRecordDeposit = entersInProgress && !openDeposit
  const shouldReturnDeposit = payload.returnDeposit
    && payload.status === BookingStatus.Closed
    && Boolean(openDeposit)

  if (
    openDeposit
    && !shouldReturnDeposit
    && existingBooking
    && !sameBookingItems(existingBooking.items, payload.items)
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Сначала верните залог.'
    })
  }

  const booking = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: {
        id: payload.id
      },
      select: {
        status: true,
        startDate: true,
        endDate: true,
        closeDate: true,
        type: true,
        pickupPointId: true,
        pickupPoint: {
          select: {
            label: true,
            address: true
          }
        },
        deliveryAddress: true,
        deliveryCost: true,
        customerName: true,
        customerPhone: true,
        customerEmail: true,
        comment: true,
        saleAmount: true,
        totalCost: true,
        saleTotalCost: true,
        deposit: true,
        items: {
          select: {
            quantity: true,
            product: {
              select: {
                name: true
              }
            }
          }
        },
        extraServices: {
          select: {
            name: true,
            price: true
          }
        }
      }
    })
    let nextPickupLabel = existing?.pickupPoint.label || existing?.pickupPoint.address || '—'

    if (existing && existing.pickupPointId !== delivery.pickupPointId) {
      const nextPickupPoint = await tx.rentalPoint.findUnique({
        where: {
          id: delivery.pickupPointId
        },
        select: {
          label: true,
          address: true
        }
      })

      nextPickupLabel = nextPickupPoint?.label || nextPickupPoint?.address || '—'
    }

    const changes: string[] = []

    if (existing) {
      if (existing.status !== payload.status) {
        changes.push(formatActivityStatusChange('Booking', existing.status, payload.status))
      }

      if (
        existing.status !== BookingStatus.InProgress
        && payload.status === BookingStatus.InProgress
      ) {
        const rentalAmount = payload.saleTotalCost > 0 ? payload.saleTotalCost : payload.totalCost
        changes.push(
          `Взял залог: ${formatLogMoney(payload.deposit)} · аренда: ${formatLogMoney(rentalAmount)}`
        )
      }

      if (!sameDate(existing.startDate, payload.parsedStartDate)) {
        addFieldChange(changes, 'Дата начала', formatLogDate(existing.startDate), formatLogDate(payload.parsedStartDate))
      }

      if (!sameDate(existing.endDate, payload.parsedEndDate)) {
        addFieldChange(changes, 'Дата окончания', formatLogDate(existing.endDate), formatLogDate(payload.parsedEndDate))
      }

      if (!sameDate(existing.closeDate, payload.parsedCloseDate)) {
        addFieldChange(changes, 'Дата закрытия', formatLogDate(existing.closeDate), formatLogDate(payload.parsedCloseDate))
      }

      const nextType = payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup'

      if (existing.type !== nextType) {
        addFieldChange(changes, 'Тип', getOrderTypeLabel(existing.type), getOrderTypeLabel(nextType))
      }

      if (existing.pickupPointId !== delivery.pickupPointId) {
        addFieldChange(
          changes,
          'Пункт выдачи',
          existing.pickupPoint.label || existing.pickupPoint.address || '—',
          nextPickupLabel
        )
      }

      addFieldChange(changes, 'Адрес доставки', textValue(existing.deliveryAddress), textValue(delivery.deliveryAddress))

      if (existing.deliveryCost !== delivery.deliveryCost) {
        addFieldChange(changes, 'Стоимость доставки', formatLogMoney(existing.deliveryCost), formatLogMoney(delivery.deliveryCost))
      }

      addFieldChange(changes, 'Имя клиента', textValue(existing.customerName), textValue(clientData.customerName))
      addFieldChange(changes, 'Телефон', textValue(existing.customerPhone), textValue(clientData.customerPhone))
      addFieldChange(changes, 'Почта', textValue(existing.customerEmail), textValue(clientData.customerEmail))
      addFieldChange(changes, 'Комментарий', textValue(existing.comment), textValue(payload.comment))

      if (existing.saleAmount !== payload.saleAmount) {
        addFieldChange(changes, 'Скидка', `${existing.saleAmount}%`, `${payload.saleAmount}%`)
      }

      if (existing.totalCost !== payload.totalCost) {
        addFieldChange(changes, 'Сумма', formatLogMoney(existing.totalCost), formatLogMoney(payload.totalCost))
      }

      if (existing.saleTotalCost !== payload.saleTotalCost) {
        addFieldChange(changes, 'Итого', formatLogMoney(existing.saleTotalCost), formatLogMoney(payload.saleTotalCost))
      }

      if (existing.deposit !== payload.deposit) {
        addFieldChange(changes, 'Залог', formatLogMoney(existing.deposit), formatLogMoney(payload.deposit))
      }

      const previousItems = describeBookingLines(
        existing.items.map(item => `${item.product.name} × ${item.quantity}`)
      )
      const nextItems = describeBookingLines(
        payload.items.map(item => `${productMap.get(item.productId)?.name || 'Товар'} × ${item.quantity}`)
      )
      addFieldChange(changes, 'Товары', previousItems, nextItems)

      const previousServices = describeBookingLines(
        existing.extraServices.map(service => `${service.name} (${formatLogMoney(service.price)})`)
      )
      const nextServices = describeBookingLines(
        payload.extraServices.map(service => `${service.name} (${formatLogMoney(service.price)})`)
      )
      addFieldChange(changes, 'Доп. услуги', previousServices, nextServices)
    }

    const statusChanged = existing != null && existing.status !== payload.status
    const statusOnly = statusChanged
      && changes.length > 0
      && changes.every(change => (
        change.startsWith('Статус аренды:')
        || change.startsWith('Взял залог:')
      ))
    const updated = await tx.booking.update({
      where: {
        id: payload.id
      },
      data: {
        startDate: payload.parsedStartDate,
        endDate: payload.parsedEndDate,
        closeDate: payload.parsedCloseDate,
        pickupPointId: delivery.pickupPointId,
        status: payload.status as PrismaBookingStatus,
        type: payload.orderType === 'delivery' ? 'Delivery' : 'SelfPickup',
        deliveryAddress: delivery.deliveryAddress,
        deliveryCost: delivery.deliveryCost,
        administratedById,
        clientId: clientData.clientId,
        customerName: clientData.customerName,
        customerPhone: clientData.customerPhone,
        customerEmail: clientData.customerEmail,
        comment: payload.comment,
        saleAmount: payload.saleAmount,
        totalCost: payload.totalCost,
        saleTotalCost: payload.saleTotalCost,
        deposit: payload.deposit,
        extraServices: {
          set: extraServices
        },
        items: {
          deleteMany: {},
          create: buildBookingItems(payload)
        }
      },
      select: {
        id: true
      }
    })

    if (shouldRecordDeposit) {
      await recordBookingDeposit(tx, {
        bookingId: updated.id,
        actorId: sessionUserId,
        amount: payload.deposit,
        label: bookingLabel,
        items: depositItemsFromPayload(payload, productMap)
      })
    }

    if (shouldReturnDeposit) {
      await markBookingDepositReturned(tx, {
        bookingId: updated.id,
        actorId: sessionUserId,
        label: bookingLabel,
        amount: payload.deposit,
        comment: payload.depositComment
      })
    } else if (payload.depositComment !== undefined) {
      const saved = await setBookingDepositComment(tx, updated.id, payload.depositComment)

      if (!saved && payload.depositComment && payload.deposit >= 1) {
        await recordBookingDeposit(tx, {
          bookingId: updated.id,
          actorId: sessionUserId,
          amount: payload.deposit,
          label: bookingLabel,
          comment: payload.depositComment,
          items: depositItemsFromPayload(payload, productMap)
        })
      }
    }

    const specialChanges = changes.filter(change => (
      change.startsWith('Статус аренды:')
      || change.startsWith('Взял залог:')
    ))
    const fieldChanges = changes.filter(change => (
      !change.startsWith('Статус аренды:')
      && !change.startsWith('Взял залог:')
    ))
    const summaryParts = [
      ...specialChanges,
      ...(fieldChanges.length ? [`Изменены поля: ${fieldChanges.join(', ')}`] : [])
    ]

    await writeActivityLog(tx, {
      actorId: sessionUserId,
      action: statusOnly ? 'StatusChange' : 'Update',
      entityType: 'Booking',
      entityId: updated.id,
      entityLabel: bookingLabel,
      previousStatus: statusChanged ? existing?.status : null,
      nextStatus: statusChanged ? payload.status : null,
      summary: summaryParts.length
        ? summaryParts.join('\n')
        : `Изменена аренда «${bookingLabel}»: поля не менялись`
    })

    return updated
  })

  return {
    id: booking.id
  }
}

export async function deleteAdminBooking(bookingId: string, actorId: string | null) {
  const normalizedBookingId = bookingId.trim()

  if (!normalizedBookingId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор брони.'
    })
  }

  const existingBooking = await prisma.booking.findUnique({
    where: {
      id: normalizedBookingId
    },
    select: {
      id: true,
      customerName: true,
      customerPhone: true
    }
  })

  if (!existingBooking) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Бронь не найдена'
    })
  }

  const bookingLabel = existingBooking.customerName || existingBooking.customerPhone || existingBooking.id

  await prisma.$transaction(async (tx) => {
    await tx.booking.delete({
      where: {
        id: existingBooking.id
      }
    })

    await writeActivityLog(tx, {
      actorId,
      action: 'Delete',
      entityType: 'Booking',
      entityId: existingBooking.id,
      entityLabel: bookingLabel,
      summary: `Удалена аренда «${bookingLabel}»`
    })
  })

  return {
    message: 'Бронь удалена'
  }
}
