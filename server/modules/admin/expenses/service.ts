import type {
  NormalizedAdminExpensePayload,
  NormalizedExpensesTableFetchDto
} from '#server/modules/admin/expenses/types'
import type {
  AdminExpenseFormResponse,
  AdminExpenseTableResponse,
  AdminExpenseUpsertResponse
} from '#shared/types/admin/response/expense.respons'

import { writeActivityLog } from '#server/modules/admin/activity-log/service'
import { prisma } from '#server/shared/prisma'

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function buildFullName(name: string, surname: string | null, patronymic: string | null) {
  return [surname, name, patronymic].filter(Boolean).join(' ')
}

async function resolveCategory(
  tx: any,
  payload: NormalizedAdminExpensePayload
) {
  if (payload.categoryId) {
    const category = await tx.expenseCategory.findUnique({
      where: {
        id: payload.categoryId
      },
      select: {
        id: true,
        name: true
      }
    })

    if (!category) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Выбранная группа расходов не найдена.'
      })
    }

    return {
      id: category.id,
      name: category.name,
      isNew: false
    }
  }

  const existingCategory = await tx.expenseCategory.findFirst({
    where: {
      name: payload.newCategoryName
    },
    select: {
      id: true,
      name: true
    }
  })

  if (existingCategory) {
    return {
      id: existingCategory.id,
      name: existingCategory.name,
      isNew: false
    }
  }

  const category = await tx.expenseCategory.create({
    data: {
      name: payload.newCategoryName as string
    },
    select: {
      id: true,
      name: true
    }
  })

  return {
    id: category.id,
    name: category.name,
    isNew: true
  }
}

async function resolveRentalPointId(tx: any, rentalPointId: string | null) {
  if (!rentalPointId) {
    return null
  }

  const rentalPoint = await tx.rentalPoint.findUnique({
    where: {
      id: rentalPointId
    },
    select: {
      id: true
    }
  })

  if (!rentalPoint) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный пункт проката не найден.'
    })
  }

  return rentalPoint.id
}

async function resolveCreatedById(tx: any, sessionUserId: string | null) {
  if (!sessionUserId) {
    return null
  }

  const user = await tx.user.findUnique({
    where: {
      id: sessionUserId
    },
    select: {
      id: true
    }
  })

  return user?.id ?? null
}

function buildExpensesWhere(filters: NormalizedExpensesTableFetchDto['filters']) {
  const endDateExclusive = filters.endDate ? addDays(filters.endDate, 1) : null

  return {
    ...(filters.categoryId
      ? {
          categoryId: filters.categoryId
        }
      : {}),
    ...((filters.startDate || endDateExclusive)
      ? {
          expenseDate: {
            ...(filters.startDate ? { gte: filters.startDate } : {}),
            ...(endDateExclusive ? { lt: endDateExclusive } : {})
          }
        }
      : {})
  }
}

export async function getAdminExpenseFormData(): Promise<AdminExpenseFormResponse> {
  const [categories, rentalPoints] = await Promise.all([
    prisma.expenseCategory.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: {
        name: 'asc'
      }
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
    })
  ])

  return {
    categories: categories.map(category => ({
      id: category.id,
      name: category.name
    })),
    rentalPoints: rentalPoints.map(rentalPoint => ({
      value: rentalPoint.id,
      label: rentalPoint.label,
      address: rentalPoint.address
    }))
  }
}

export async function createAdminExpense(
  payload: NormalizedAdminExpensePayload,
  sessionUserId: string | null
): Promise<AdminExpenseUpsertResponse> {
  return prisma.$transaction(async (tx) => {
    const [category, rentalPointId, createdById] = await Promise.all([
      resolveCategory(tx, payload),
      resolveRentalPointId(tx, payload.rentalPointId),
      resolveCreatedById(tx, sessionUserId)
    ])

    const expense = await tx.expense.create({
      data: {
        title: payload.title,
        amount: payload.amount,
        categoryId: category.id,
        expenseDate: payload.expenseDate,
        rentalPointId,
        comment: payload.comment,
        createdById
      },
      select: {
        id: true
      }
    })

    await writeActivityLog(tx, {
      actorId: sessionUserId,
      action: 'Create',
      entityType: 'Expense',
      entityId: expense.id,
      entityLabel: payload.title,
      summary: `Создан расход «${payload.title}»`
    })

    return {
      id: expense.id,
      category
    }
  })
}

export async function deleteAdminExpense(expenseId: string, actorId: string | null) {
  const normalizedExpenseId = expenseId.trim()

  if (!normalizedExpenseId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан идентификатор расхода.'
    })
  }

  const existingExpense = await prisma.expense.findUnique({
    where: {
      id: normalizedExpenseId
    },
    select: {
      id: true,
      title: true
    }
  })

  if (!existingExpense) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Расход не найден.'
    })
  }

  await prisma.$transaction(async (tx) => {
    await tx.expense.delete({
      where: {
        id: existingExpense.id
      }
    })

    await writeActivityLog(tx, {
      actorId,
      action: 'Delete',
      entityType: 'Expense',
      entityId: existingExpense.id,
      entityLabel: existingExpense.title,
      summary: `Удалён расход «${existingExpense.title}»`
    })
  })

  return {
    id: existingExpense.id
  }
}

export async function getAdminExpensesTable(
  dto: NormalizedExpensesTableFetchDto
): Promise<AdminExpenseTableResponse> {
  const [categories, expenses] = await Promise.all([
    prisma.expenseCategory.findMany({
      select: {
        id: true,
        name: true
      },
      orderBy: {
        name: 'asc'
      }
    }),
    prisma.expense.findMany({
      where: buildExpensesWhere(dto.filters),
      select: {
        id: true,
        title: true,
        amount: true,
        expenseDate: true,
        comment: true,
        createdAt: true,
        category: {
          select: {
            id: true,
            name: true
          }
        },
        rentalPoint: {
          select: {
            label: true,
            address: true
          }
        },
        createdBy: {
          select: {
            name: true,
            surname: true,
            patronymic: true
          }
        }
      },
      orderBy: [
        {
          expenseDate: 'desc'
        },
        {
          createdAt: 'desc'
        }
      ]
    })
  ])

  const items = expenses.map(expense => ({
    id: expense.id,
    title: expense.title,
    amount: expense.amount,
    expenseDate: expense.expenseDate.toISOString(),
    categoryId: expense.category.id,
    categoryName: expense.category.name,
    rentalPointLabel: expense.rentalPoint?.label ?? expense.rentalPoint?.address ?? null,
    comment: expense.comment,
    createdAt: expense.createdAt.toISOString(),
    createdByName: expense.createdBy
      ? buildFullName(expense.createdBy.name, expense.createdBy.surname, expense.createdBy.patronymic)
      : null
  }))

  return {
    items,
    filters: {
      categories: categories.map(category => ({
        id: category.id,
        name: category.name
      }))
    },
    summary: {
      totalAmount: items.reduce((total, item) => total + item.amount, 0),
      totalItems: items.length
    }
  }
}
