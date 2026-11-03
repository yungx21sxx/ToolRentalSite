export function padDatePart(value: number) {
  return String(value).padStart(2, '0')
}

export function formatDateOnly(date: Date) {
  return [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate())
  ].join('-')
}

export function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return null
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))

  if (formatDateOnly(date) !== value) {
    return null
  }

  return date
}

export function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function startOfWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = start.getDay()
  const diff = day === 0 ? -6 : 1 - day
  start.setDate(start.getDate() + diff)
  return start
}

export function formatTime(date: Date) {
  return `${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}`
}

export function formatWeekday(date: Date) {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date)
}

export function formatDayMonth(date: Date) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short'
  }).format(date)
}

export function formatWeekTitle(start: Date) {
  const end = addDays(start, 6)
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
  const startLabel = sameMonth
    ? String(start.getDate())
    : formatDayMonth(start)

  return `${startLabel} – ${formatDayMonth(end)} ${end.getFullYear()}`
}

export function combineDateAndTime(date: string, time: string, nextDay = false) {
  const parsedDate = parseDateOnly(date)
  const match = /^(\d{2}):(\d{2})$/.exec(time)

  if (!parsedDate || !match) {
    return null
  }

  const result = new Date(
    parsedDate.getFullYear(),
    parsedDate.getMonth(),
    parsedDate.getDate(),
    Number(match[1]),
    Number(match[2]),
    0,
    0
  )

  if (nextDay) {
    result.setDate(result.getDate() + 1)
  }

  return result
}

export function timeToMinutes(time: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(time)

  if (!match) {
    return null
  }

  return Number(match[1]) * 60 + Number(match[2])
}

export function moveIntervalToDate(startsAt: string, endsAt: string, date: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  const day = parseDateOnly(date)

  if (!day || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null
  }

  const nextStart = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    start.getHours(),
    start.getMinutes(),
    0,
    0
  )

  return {
    startsAt: nextStart.toISOString(),
    endsAt: new Date(nextStart.getTime() + (end.getTime() - start.getTime())).toISOString()
  }
}
