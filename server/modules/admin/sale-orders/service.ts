import type { NormalizedSaleOrdersTableFetchDto } from '#server/modules/admin/sale-orders/normalize'
import type { SaleOrderStatus as SharedSaleOrderStatus } from '#shared/enums/sale-orders'
import type {
  AdminSaleOrderFilterCategoryOption,
  AdminSaleOrderFilterRentalPointOption,
  AdminSaleOrderTableProductResponse,
  AdminSaleOrderTableResponse,
  AdminSaleOrderTableRowResponse,
  AdminSaleOrderType
} from '#shared/types/admin/response/sale-order-table.response'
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

function buildWhere(dto: NormalizedSaleOrdersTableFetchDto): Prisma.SaleOrderWhereInput {
  const filters: Prisma.SaleOrderWhereInput[] = []

  if (dto.filters.startDate) {
    filters.push({
      createdAt: {
        gte: new Date(dto.filters.startDate)
      }
    })
  }

  if (dto.filters.endDate) {
    const endDate = new Date(dto.filters.endDate)
    endDate.setHours(23, 59, 59, 999)
    filters.push({
      createdAt: {
        lte: endDate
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

function buildOrderBy(dto: NormalizedSaleOrdersTableFetchDto): Prisma.SaleOrderOrderByWithRelationInput[] {
  return dto.sorting.map((item) => {
    if (item.field === 'saleTotalCost') {
      return {
        saleTotalCost: item.direction
      }
    }

    return {
      createdAt: item.direction
    }
  })
}

function mapProducts(items: Array<{ quantity: number, product: { id: string, name: string } }>): AdminSaleOrderTableProductResponse[] {
  return items.map(item => ({
    productId: item.product.id,
    productShortName: truncateProductName(item.product.name),
    quantity: item.quantity
  }))
}

function mapRow(order: {
  id: string
  createdAt: Date
  status: string
  type: string
  deliveryAddress: string | null
  totalCost: number
  saleAmount: number
  saleTotalCost: number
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
    quantity: number
    product: {
      id: string
      name: string
    }
  }>
}): AdminSaleOrderTableRowResponse {
  const fullName = order.client
    ? buildFullName(order.client.name, order.client.surname, order.client.patronymic)
    : order.customerName?.trim() || 'Без имени'

  return {
    id: order.id,
    createdAt: order.createdAt.toISOString(),
    userId: order.client?.id ?? null,
    userFullName: fullName || 'Без имени',
    phone: order.client?.phone || order.customerPhone?.trim() || 'Не указан',
    type: order.type as AdminSaleOrderType,
    deliveryAddress: order.deliveryAddress,
    pickupPointId: order.pickupPoint.id,
    pickupPointLabel: order.pickupPoint.label,
    status: order.status as SharedSaleOrderStatus,
    totalCost: order.totalCost,
    saleAmount: order.saleAmount,
    saleTotalCost: order.saleTotalCost,
    products: mapProducts(order.items)
  }
}

async function getFilterOptions() {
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
    categories: categories.map<AdminSaleOrderFilterCategoryOption>(category => ({
      id: category.id,
      name: category.name,
      subcategories: category.subCategories.map(subcategory => ({
        id: subcategory.id,
        name: subcategory.name
      }))
    })),
    rentalPoints: rentalPoints.map<AdminSaleOrderFilterRentalPointOption>(point => ({
      id: point.id,
      label: point.label
    }))
  }
}

export async function getAdminSaleOrdersTable(
  dto: NormalizedSaleOrdersTableFetchDto
): Promise<AdminSaleOrderTableResponse> {
  const where = buildWhere(dto)
  const orderBy = buildOrderBy(dto)
  const skip = (dto.page - 1) * dto.pageSize

  const [total, orders, filters] = await Promise.all([
    prisma.saleOrder.count({ where }),
    prisma.saleOrder.findMany({
      where,
      orderBy,
      skip,
      take: dto.pageSize,
      select: {
        id: true,
        createdAt: true,
        status: true,
        type: true,
        deliveryAddress: true,
        totalCost: true,
        saleAmount: true,
        saleTotalCost: true,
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
        },
        items: {
          orderBy: {
            product: {
              name: 'asc'
            }
          },
          select: {
            quantity: true,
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
    getFilterOptions()
  ])

  return {
    items: orders.map(mapRow),
    meta: {
      page: dto.page,
      pageSize: dto.pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / dto.pageSize))
    },
    filters
  }
}
