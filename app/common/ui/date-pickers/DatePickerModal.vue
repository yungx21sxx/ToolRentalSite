<script lang="ts" setup>
import { DatePicker as VDatePicker } from 'v-calendar'
import { computed, ref, watch } from 'vue'
import { UDrawer, UModal } from '#components'
import { useDevice } from '#imports'

interface DatePickerModelValue {
  startDate: Date | null
  endDate: Date | null
}

type CalendarRangeValue = {
  start: Date
  end: Date
} | null

const props = defineProps<{
  withoutMinDate?: boolean
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const selectedDates = defineModel<DatePickerModelValue>('dates', {
  default: () => ({
    startDate: null,
    endDate: null
  })
})

const { isMobile } = useDevice()

const today = new Date()
const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
const mobileMaxDate = new Date(minDate.getFullYear(), minDate.getMonth() + 12, minDate.getDate())

const draftDates = ref<DatePickerModelValue>({
  startDate: selectedDates.value.startDate,
  endDate: selectedDates.value.endDate
})

const calendarColumns = computed(() => {
  return isMobile ? 1 : 2
})

const calendarRows = computed(() => {
  return isMobile ? 12 : 1
})

const resolvedMinDate = computed(() => {
  return props.withoutMinDate ? undefined : minDate
})

const calendarRange = computed<CalendarRangeValue>({
  get() {
    if (!draftDates.value.startDate || !draftDates.value.endDate) {
      return null
    }

    return {
      start: draftDates.value.startDate,
      end: draftDates.value.endDate
    }
  },
  set(value) {
    draftDates.value = {
      startDate: value?.start ?? null,
      endDate: value?.end ?? null
    }
  }
})

const formattedSelection = computed(() => {
  if (!draftDates.value.startDate && !draftDates.value.endDate) {
    return 'Выберите даты аренды'
  }

  const formatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long'
  })

  if (draftDates.value.startDate && draftDates.value.endDate) {
    return `${formatter.format(draftDates.value.startDate)} - ${formatter.format(draftDates.value.endDate)}`
  }

  return draftDates.value.startDate
    ? formatter.format(draftDates.value.startDate)
    : formatter.format(draftDates.value.endDate as Date)
})

const overlayComponent = computed(() => {
  return isMobile ? UDrawer : UModal
})

const overlayUi = computed(() => {
  if (isMobile) {
    return {
      content: 'flex h-[92dvh] max-h-[92dvh] flex-col',
      body: 'flex min-h-0 flex-1 flex-col overflow-y-auto'
    }
  }

  return {
    content: 'sm:max-w-2xl'
  }
})

watch(
  isOpen,
  (value) => {
    if (!value) {
      return
    }

    draftDates.value = {
      startDate: selectedDates.value.startDate,
      endDate: selectedDates.value.endDate
    }
  }
)

watch(
  selectedDates,
  (value) => {
    if (isOpen.value) {
      return
    }

    draftDates.value = {
      startDate: value.startDate,
      endDate: value.endDate
    }
  },
  {
    deep: true
  }
)

function clearDates() {
  draftDates.value = {
    startDate: null,
    endDate: null
  }

  selectedDates.value = {
    startDate: null,
    endDate: null
  }
}

function applyDates() {
  selectedDates.value = {
    startDate: draftDates.value.startDate,
    endDate: draftDates.value.endDate
  }
  isOpen.value = false
}
</script>

<template>
  <component
    :is="overlayComponent"
    v-model:open="isOpen"
    :dismissible="true"
    :title="isMobile ? 'Выбор дат' : 'Выберите даты аренды'"
    :description="formattedSelection"
    :ui="overlayUi"
  >
    <template #body>
      <div
        class="flex h-full min-h-0 flex-col gap-4"
        :class="isMobile ? 'mb-36' : ''"
      >
        <div class="rounded-2xl border border-default bg-default p-3 sm:p-4">
          <VDatePicker
            ref="calendar"
            v-model.range="calendarRange"
            locale="ru"
            color="orange"
            transparent
            borderless
            expanded
            trim-weeks
            :columns="calendarColumns"
            :rows="calendarRows"
            :min-date="resolvedMinDate"
            :max-date="isMobile ? mobileMaxDate : undefined"
          />
        </div>

        <div
          class="mt-auto flex flex-col gap-3 border-t border-default pt-4 sm:flex-row sm:items-center sm:justify-between"
          :class="isMobile ? 'fixed inset-x-0 bottom-0 z-20 border-t bg-default px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]' : ''"
        >
          <div class="flex gap-3">
            <UButton
              color="neutral"
              variant="outline"
              class="flex-1 justify-center sm:flex-none"
              @click="clearDates"
            >
              Сбросить
            </UButton>

            <UButton
              color="primary"
              class="flex-1 justify-center sm:flex-none"
              @click="applyDates"
            >
              Применить
            </UButton>
          </div>
        </div>
      </div>
    </template>
  </component>
</template>
