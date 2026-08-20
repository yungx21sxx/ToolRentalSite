import type { WritableComputedRef } from 'vue'

import { computed } from 'vue'

function padDatePart(value: number) {
  return String(value).padStart(2, '0')
}

function formatLocalDate(date: Date) {
  return [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate())
  ].join('-')
}

function formatLocalTime(date: Date, withSeconds = false) {
  const parts = [
    padDatePart(date.getHours()),
    padDatePart(date.getMinutes())
  ]

  if (withSeconds) {
    parts.push(padDatePart(date.getSeconds()))
  }

  return parts.join(':')
}

function formatTimeZoneOffset(offsetInMinutes: number) {
  const sign = offsetInMinutes <= 0 ? '+' : '-'
  const absoluteOffset = Math.abs(offsetInMinutes)

  return `${sign}${padDatePart(Math.floor(absoluteOffset / 60))}:${padDatePart(absoluteOffset % 60)}`
}

function parseDateTimeModelValue(value: string) {
  if (!value.trim()) {
    return null
  }

  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    return null
  }

  return parsedDate
}

function buildDateTimeValue(dateValue: Date | null) {
  if (!dateValue || Number.isNaN(dateValue.getTime())) {
    return ''
  }

  return `${formatLocalDate(dateValue)}T${formatLocalTime(dateValue, true)}${formatTimeZoneOffset(dateValue.getTimezoneOffset())}`
}

export function useDateTime(model: WritableComputedRef<string>) {
  const hasValue = computed(() => Boolean(model.value.trim()))

  const dateTimeModel = computed<Date | null>({
    get() {
      return parseDateTimeModelValue(model.value)
    },
    set(value) {
      model.value = buildDateTimeValue(value)
    }
  })

  const formattedValue = computed(() => {
    if (!dateTimeModel.value) {
      return 'Выбрать дату и время'
    }

    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(dateTimeModel.value)
  })

  function setNow() {
    dateTimeModel.value = new Date()
  }

  function clear() {
    model.value = ''
  }

  return {
    hasValue,
    dateTimeModel,
    formattedValue,
    setNow,
    clear
  }
}
