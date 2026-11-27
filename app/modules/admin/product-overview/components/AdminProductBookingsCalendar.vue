<script lang="ts" setup>
import type { BookingStatus } from '#shared/enums/bookings'
import type { ProductCalendarBookingsResponse } from '#shared/types/admin/response/product-calendar.response'

import { Calendar as VCalendar } from 'v-calendar'
import { computed, ref } from 'vue'

import { apiFetch } from '~/common/api/client'
import { bookingStatusMap } from '~/common/orders/status'

const props = defineProps<{
  productId: string
}>()

interface CalendarPage {
  month: number
  year: number
}

const { isMobile } = useDevice()

const bookings = ref<ProductCalendarBookingsResponse['items']>([])
const loadError = ref('')

const calendarColumns = computed(() => {
  return isMobile ? 1 : 3
})

const highlightColor: Record<BookingStatus, string> = {
  SiteRequest: 'yellow',
  Booked: 'blue',
  InProgress: 'green',
  Overdue: 'red',
  Closed: 'gray',
  Cancelled: 'gray'
}

const attributes = computed(() => {
  return bookings.value.map(booking => ({
    key: booking.id,
    highlight: {
      color: highlightColor[booking.status],
      fillMode: 'light'
    },
    dates: {
      start: new Date(booking.startDate),
      end: new Date(booking.endDate)
    },
    popover: {
      label: `${booking.customerName} · ${booking.quantity} шт. · ${bookingStatusMap[booking.status].label}`,
      visibility: 'click',
      isInteractive: true
    }
  }))
})

async function loadPages(pages: CalendarPage[]) {
  const first = pages[0]
  const last = pages[pages.length - 1]

  if (!first || !last) {
    return
  }

  const from = new Date(first.year, first.month - 1, 1)
  from.setDate(from.getDate() - 7)
  const to = new Date(last.year, last.month, 8)

  try {
    const response = await apiFetch<ProductCalendarBookingsResponse>(
      `/api/admin/product/${props.productId}/calendar`,
      {
        query: {
          from: from.toISOString(),
          to: to.toISOString()
        }
      }
    )
    bookings.value = response.items
    loadError.value = ''
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Не удалось загрузить брони.'
  }
}

function onPages(pages: CalendarPage[]) {
  loadPages(pages)
}
</script>

<template>
  <section class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold text-highlighted">
          Календарь броней
        </h3>
        <p class="mt-0.5 text-xs text-muted">
          Нажмите на подсвеченный день, чтобы увидеть клиента и открыть бронь.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-yellow-400" />
          заявка
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-blue-500" />
          бронь
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-green-500" />
          в работе
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-red-500" />
          просрочка
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-gray-400" />
          закрыта
        </span>
      </div>
    </div>

    <p
      v-if="loadError"
      class="mb-3 text-sm text-error"
    >
      {{ loadError }}
    </p>
    <div
      class="mx-auto"
      :class="isMobile ? 'max-w-[500px]' : 'max-w-[1200px]'"
    >
      <VCalendar
        locale="ru"
        transparent
        borderless
        expanded
        trim-weeks
        :columns="calendarColumns"
        :attributes="attributes"
        @update:pages="onPages"
      >
        <template #day-popover="{ dayTitle, attributes: dayAttributes, hide }">
          <div class="vc-day-popover-container space-y-3 p-3">
            <div
              v-if="dayTitle"
              class="vc-day-popover-header text-sm font-medium text-muted"
            >
              {{ dayTitle }}
            </div>
            <div
              v-for="attribute in dayAttributes"
              :key="attribute.key"
              class="flex items-center gap-3"
            >
              <span class="min-w-0 flex-1 text-sm leading-snug text-highlighted">
                {{ attribute.popover?.label }}
              </span>
              <UButton
                :to="`/admin/bookings/${attribute.key}`"
                color="primary"
                variant="soft"
                size="sm"
                icon="i-lucide-square-pen"
                @click="hide"
              >
                Открыть
              </UButton>
            </div>
          </div>
        </template>
      </VCalendar>
    </div>
  </section>
</template>
