import type {
  NormalizedBookingsProductTableFetchDto,
  NormalizedBookingsTableFetchDto
} from '#server/modules/admin/bookings/types'
import type { BookingStatus as SharedBookingStatus } from '#shared/enums/bookings'
import type {
  AdminBookingFilterCategoryOption,
  AdminBookingFilterRentalPointOption,
  AdminBookingTableExtraServiceResponse,
  AdminBookingTableProductResponse,
  AdminBookingTableResponse,
  AdminBookingTableRowResponse,
  AdminProductBookingTableResponse
} from '#shared/types/admin/response/booking-table.response'
import type { Prisma } from '../../../../prisma/generated/client'

import { prisma } from '#server/shared/prisma'

function buildFullName(name?: string | null, surname?: string | null, patronymic?: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ').trim()
}

function truncateProductName(name: string, maxLength = 48) {
  const normalizedName = name.trim()

  if (normalizedName.length <= maxLength) {
    return normalizedName
  }

  return `${normalizedName.slice(0, maxLength - 1).trimEnd()}…`
}

function formatProductLabel(items: Array<{ product: { id: string, name: string } }>) {
  const firstItem = items[0]

  if (!firstItem) {
    return {
      productId: null,
      productShortName: 'Товар не найден'
    }
  }

  const suffix = items.length > 1 ? ` +${items.length - 1}` : ''

  return {
    productId: firstItem.product.id,
    productShortName: `${truncateProductName(firstItem.product.name)}${suffix}`
  }
}

function formatProducts(items: Array<{ product: { id: string, name: string } }>): AdminBookingTableProductResponse[] {
  return items.map(item => ({
    productId: item.product.id,
    productShortName: truncateProductName(item.product.name)
  }))
}

function formatExtraServices(
  extraServices: Array<{ name: string, price: number }>
): AdminBookingTableExtraServiceResponse[] {
  return extraServices.map(service => ({
    name: service.name.trim(),
    price: service.price
  }))
}

function buildBookingsWhere(dto: NormalizedBookingsTableFetchDto): Prisma.BookingWhereInput {
  const filters: Prisma.BookingWhereInput[] = []

  if (dto.filters.startDate) {
    filters.push({
      startDate: {
        gte: new Date(dto.filters.startDate)
      }
    })
  }

  if (dto.filters.endDate) {
    filters.push({
      endDate: {
        lte: new Date(dto.filters.endDate)
      }
    })
  }

  if (dto.filters.status) {
    filters.push({
      status: dto.filters.status
    })
  }

  if (dto.filters.type) {
    filters.push({
      type: dto.filters.type
    })
  }

  if (dto.filters.rentPointUUID) {
    filters.push({
      pickupPointId: dto.filters.rentPointUUID
    })
  }

  if (dto.productSearch) {
    filters.push({
      items: {
        some: {
          product: dto.productSearch.type === 'sku'
            ? {
                SKU: {
                  contains: dto.productSearch.query
                }
              }
            : {
                name: {
                  contains: dto.productSearch.query
                }
              }
        }
      }
    })
  }

  if (dto.clientSearch?.type === 'phone') {
    const digits = dto.clientSearch.query.replace(/\D/g, '')
    const national = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits
    const variants = [...new Set([
      dto.clientSearch.query.trim(),
      digits,
      national,
      national ? `7${national}` : '',
      national ? `8${national}` : ''
    ].filter(Boolean))]

    filters.push({
      OR: variants.flatMap(value => [
        {
          customerPhone: {
            contains: value
          }
        },
        {
          client: {
            phone: {
              contains: value
            }
          }
        }
      ])
    })
  }

  if (dto.clientSearch?.type === 'full-name') {
    const query = dto.clientSearch.query

    filters.push({
      OR: [
        {
          customerName: {
            contains: query
          }
        },
        {
          client: {
            name: {
              contains: query
            }
          }
        },
        {
          client: {
            surname: {
              contains: query
            }
          }
        },
        {
          client: {
            patronymic: {
              contains: query
            }
          }
        }
      ]
    })
  }

  if (dto.filters.subcategoryUUID) {
    filters.push({
      items: {
        some: {
          product: {
            subCategoryId: dto.filters.subcategoryUUID
          }
        }
      }
    })
  } else if (dto.filters.categoryUUID) {
    filters.push({
      items: {
        some: {
          product: {
            subCategory: {
              categoryId: dto.filters.categoryUUID
            }
          }
        }
      }
    })
  }

  if (!filters.length) {
    return {}
  }

  return {
    AND: filters
  }
}

function buildProductBookingsWhere(dto: NormalizedBookingsProductTableFetchDto): Prisma.BookingWhereInput {
  const filters: Prisma.BookingWhereInput[] = [
    {
      items: {
        some: {
          productId: dto.productUUID
        }
      }
    }
  ]

  if (dto.filters.startDate) {
    filters.push({
      startDate: {
        gte: new Date(dto.filters.startDate)
      }
    })
  }

  if (dto.filters.endDate) {
    filters.push({
      endDate: {
        lte: new Date(dto.filters.endDate)
      }
    })
  }

  if (dto.filters.status) {
    filters.push({
      status: dto.filters.status
    })
  }

  if (dto.filters.rentPointUUID) {
    filters.push({
      pickupPointId: dto.filters.rentPointUUID
    })
  }

  return {
    AND: filters
  }
}

function buildBookingsOrderBy(
  dto: NormalizedBookingsTableFetchDto
): Prisma.BookingOrderByWithRelationInput[] {
  return dto.sorting.map<Prisma.BookingOrderByWithRelationInput>((item) => {
    if (item.field === 'createdAt') {
      return {
        createdAt: item.direction
      }
    }

    if (item.field === 'startDate') {
      return {
        startDate: item.direction
      }
    }

    return {
      endDate: item.direction
    }
  })
}

function mapTableRow(booking: {
  id: string
  createdAt: Date
  startDate: Date
  endDate: Date
  closeDate: Date | null
  status: string
  type: 'Delivery' | 'SelfPickup'
  deliveryAddress: string | null
  saleAmount: number
  totalCost: number
  saleTotalCost: number
  deposit: number
  extraServices: Array<{
    name: string
    price: number
  }>
  customerName: string | null
  customerPhone: string | null
  client: {
    id: string
    name: string
    surname: string | null
    patronymic: string | null
    phone: string
  } | null
  pickupPoint: {
    id: string
    label: string
  }
  items: Array<{
    product: {
      id: string
      name: string
    }
  }>
}): AdminBookingTableRowResponse {
  const fullName = booking.client
    ? buildFullName(
        booking.client.name,
        booking.client.surname,
        booking.client.patronymic
      )
    : booking.customerName?.trim() || 'Без имени'
  const phone = booking.client?.phone || booking.customerPhone?.trim() || 'Не указан'
  const product = formatProductLabel(booking.items)
  const products = formatProducts(booking.items)
  const extraServices = formatExtraServices(booking.extraServices)

  return {
    id: booking.id,
    createdAt: booking.createdAt.toISOString(),
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    closeDate: booking.closeDate?.toISOString() ?? null,
    userId: booking.client?.id ?? null,
    userFullName: fullName,
    phone,
    type: booking.type,
    deliveryAddress: booking.deliveryAddress,
    pickupPointId: booking.pickupPoint.id,
    pickupPointLabel: booking.pickupPoint.label,
    status: booking.status as SharedBookingStatus,
    saleAmount: booking.saleAmount,
    totalCost: booking.totalCost,
    saleTotalCost: booking.saleTotalCost,
    deposit: booking.deposit,
    productId: product.productId,
    productShortName: product.productShortName,
    products,
    extraServices
  }
}

async function getBookingFilterOptions() {
  const [categories, rentalPoints] = await prisma.$transaction([
    prisma.category.findMany({
      orderBy: {
        name: 'asc'
      },
      select: {
        id: true,
        name: true,
        subCategories: {
          orderBy: {
            name: 'asc'
          },
          select: {
            id: true,
            name: true
          }
        }
      }
    }),
    prisma.rentalPoint.findMany({
      orderBy: {
        label: 'asc'
      },
      select: {
        id: true,
        label: true
      }
    })
  ])

  return {
    categories: categories.map<AdminBookingFilterCategoryOption>(category => ({
      id: category.id,
      name: category.name,
      subcategories: category.subCategories.map(subcategory => ({
        id: subcategory.id,
        name: subcategory.name
      }))
    })),
    rentalPoints: rentalPoints.map<AdminBookingFilterRentalPointOption>(point => ({
      id: point.id,
      label: point.label
    }))
  }
}

async function getProductBookingFilterOptions() {
  const rentalPoints = await prisma.rentalPoint.findMany({
    orderBy: {
      label: 'asc'
    },
    select: {
      id: true,
      label: true
    }
  })

  return {
    rentalPoints: rentalPoints.map<AdminBookingFilterRentalPointOption>(point => ({
      id: point.id,
      label: point.label
    }))
  }
}

function buildBookingTableSelect() {
  return {
    id: true,
    createdAt: true,
    startDate: true,
    endDate: true,
    closeDate: true,
    status: true,
    type: true,
    deliveryAddress: true,
    saleAmount: true,
    totalCost: true,
    saleTotalCost: true,
    deposit: true,
    extraServices: {
      select: {
        name: true,
        price: true
      },
      orderBy: {
        name: 'asc'
      }
    },
    customerName: true,
    customerPhone: true,
    client: {
      select: {
        id: true,
        name: true,
        surname: true,
        patronymic: true,
        phone: true
      }
    },
    pickupPoint: {
      select: {
        id: true,
        label: true
      }
    }
  } satisfies Prisma.BookingSelect
}

export async function getAdminBookingsTable(
  dto: NormalizedBookingsTableFetchDto
): Promise<AdminBookingTableResponse> {
  const where = buildBookingsWhere(dto)
  const orderBy = buildBookingsOrderBy(dto)
  const skip = (dto.page - 1) * dto.pageSize

  const [total, bookings, filters] = await Promise.all([
    prisma.booking.count({
      where
    }),
    prisma.booking.findMany({
      where,
      orderBy,
      skip,
      take: dto.pageSize,
      select: {
        ...buildBookingTableSelect(),
        items: {
          orderBy: {
            product: {
              name: 'asc'
            }
          },
          select: {
            product: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    }),
    getBookingFilterOptions()
  ])
  return {
    items: bookings.map(mapTableRow),
    meta: {
      page: dto.page,
      pageSize: dto.pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / dto.pageSize))
    },
    filters
  }
}

export async function getAdminProductBookingsTable(
  dto: NormalizedBookingsProductTableFetchDto
): Promise<AdminProductBookingTableResponse> {
  const where = buildProductBookingsWhere(dto)
  const skip = (dto.page - 1) * dto.pageSize

  const [total, bookings, filters] = await Promise.all([
    prisma.booking.count({
      where
    }),
    prisma.booking.findMany({
      where,
      orderBy: [
        {
          startDate: 'desc'
        },
        {
          createdAt: 'desc'
        }
      ],
      skip,
      take: dto.pageSize,
      select: {
        ...buildBookingTableSelect(),
        items: {
          where: {
            productId: dto.productUUID
          },
          take: 1,
          select: {
            product: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    }),
    getProductBookingFilterOptions()
  ])

  return {
    items: bookings.map(mapTableRow),
    meta: {
      page: dto.page,
      pageSize: dto.pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / dto.pageSize))
    },
    filters
  }
}
