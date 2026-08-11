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
