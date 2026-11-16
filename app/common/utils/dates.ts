function toDate(value: string | Date) {
  return value instanceof Date ? value : new Date(value)
}

export function formatNumericDate(value: string | Date | null | undefined, emptyLabel = 'Не указано') {
  if (!value) {
    return emptyLabel
  }

  const date = toDate(value)

  if (Number.isNaN(date.getTime())) {
    return emptyLabel
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date)
}

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(toDate(value))
}

export function formatShortDate(value: string | Date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit'
  }).format(toDate(value))
}

export function formatShortDateTime(value: string | Date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(toDate(value))
}

export function formatLongDateTime(value: string | Date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(toDate(value))
}

interface FormatDateRangeParams {
  startDate: Date | null | undefined
  endDate: Date | null | undefined
  emptyLabel?: string
  month?: 'short' | 'long'
}

export function formatDateRange({
  startDate,
  endDate,
  emptyLabel = 'Выбрать даты',
  month = 'short'
}: FormatDateRangeParams) {
  if (!startDate && !endDate) {
    return emptyLabel
  }

  const formatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month
  })

  if (startDate && endDate) {
    return `${formatter.format(startDate)} - ${formatter.format(endDate)}`
  }

  return startDate
    ? formatter.format(startDate)
    : formatter.format(endDate as Date)
}
