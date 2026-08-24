import type {
  NormalizedAdminExpensePayload,
  NormalizedExpensesTableFetchDto
} from '#server/modules/admin/expenses/types'
import type {
  AdminCreateExpenseDto,
  ExpensesTableFetchDto
} from '#shared/types/admin/dto/expense.dto'

function normalizeRequiredString(value: string | null | undefined, label: string) {
  const normalizedValue = value?.trim()

  if (!normalizedValue) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} обязательно.`
    })
  }

  return normalizedValue
}

function normalizeNullableString(value: string | null | undefined) {
  return value?.trim() || null
}

function parseDateValue(value: string) {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch

    return new Date(Number(year), Number(month) - 1, Number(day))
  }

  return new Date(value)
}

function normalizePositiveInteger(value: number | null | undefined, label: string) {
  if (!Number.isFinite(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  const normalizedValue = Math.floor(Number(value))

  if (normalizedValue <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} должна быть больше нуля.`
    })
  }

  return normalizedValue
}

function normalizeDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeRequiredString(value, label)
  const parsedDate = parseDateValue(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return parsedDate
}

function normalizeOptionalDate(value: string | null | undefined, label: string) {
  const normalizedValue = normalizeNullableString(value)

  if (!normalizedValue) {
    return null
  }

  const parsedDate = parseDateValue(normalizedValue)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: `${label} указана некорректно.`
    })
  }

  return parsedDate
}

function normalizeCategorySelection(dto: AdminCreateExpenseDto) {
  const categoryId = normalizeNullableString(dto.categoryId)
  const newCategoryName = normalizeNullableString(dto.newCategoryName)

  if (!categoryId && !newCategoryName) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выберите группу расходов или создайте новую.'
    })
  }

  return {
    categoryId,
    newCategoryName
  }
}

export function normalizeAdminCreateExpensePayload(
  dto: AdminCreateExpenseDto
): NormalizedAdminExpensePayload {
  const categorySelection = normalizeCategorySelection(dto)

  return {
    title: normalizeRequiredString(dto.title, 'Название расхода'),
    amount: normalizePositiveInteger(dto.amount, 'Сумма'),
    categoryId: categorySelection.categoryId,
    newCategoryName: categorySelection.newCategoryName,
    expenseDate: normalizeDate(dto.expenseDate, 'Дата расхода'),
    rentalPointId: normalizeNullableString(dto.rentalPointId),
    comment: normalizeNullableString(dto.comment)
  }
}

export function normalizeExpensesTableFetchDto(
  dto: ExpensesTableFetchDto
): NormalizedExpensesTableFetchDto {
  const startDate = normalizeOptionalDate(dto?.filters?.startDate, 'Дата начала периода')
  const endDate = normalizeOptionalDate(dto?.filters?.endDate, 'Дата окончания периода')

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата начала периода не может быть позже даты окончания.'
    })
  }

  return {
    filters: {
      categoryId: normalizeNullableString(dto?.filters?.categoryId),
      startDate,
      endDate
    }
  }
}
