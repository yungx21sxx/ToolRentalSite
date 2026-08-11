<script lang="ts" setup>
import type { RentalPointOption } from '#shared/config/rental-points'

import { computed, ref } from 'vue'

import DatePickerModal from '~/common/ui/date-pickers/DatePickerModal.vue'
import { formatDateRange } from '~/common/utils/dates'

const props = defineProps<{
  startDate: string | null
  endDate: string | null
  rentalPointOptions: RentalPointOption[]
  selectedRentalPointId: string | null
  hasItems: boolean
}>()

const emit = defineEmits<{
  updateDateRange: [{ startDate: string | null, endDate: string | null }]
  updateRentalPoint: [string | null]
  clearCart: []
}>()

const isDatePickerOpen = ref(false)

const selectedDates = computed({
  get() {
    return {
      startDate: props.startDate ? new Date(props.startDate) : null,
      endDate: props.endDate ? new Date(props.endDate) : null
    }
  },
  set(value: { startDate: Date | null, endDate: Date | null }) {
    emit('updateDateRange', {
      startDate: value.startDate ? value.startDate.toISOString() : null,
      endDate: value.endDate ? value.endDate.toISOString() : null
    })
  }
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: selectedDates.value.startDate,
    endDate: selectedDates.value.endDate,
    emptyLabel: 'Выберите даты аренды'
  })
})

const hasSelectedDates = computed(() => {
  return Boolean(props.startDate || props.endDate)
})

const selectedRentalPointModel = computed({
  get: () => props.selectedRentalPointId ?? undefined,
  set: (value: string | number | null) => {
    if (value === null) {
      emit('updateRentalPoint', null)
      return
    }

    if (typeof value !== 'string') {
      return
    }

    emit('updateRentalPoint', value)
  }
})

const hasSelectedRentalPoint = computed(() => {
  return Boolean(props.selectedRentalPointId)
})
</script>

<template>
  <div class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5">
    <div class="grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px_auto]">
      <div class="rounded-2xl border border-default bg-neutral-50 p-3">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Даты аренды
        </p>

        <div class="flex gap-2">
          <UButton
            color="neutral"
            variant="outline"
            size="lg"
            icon="i-lucide-calendar-days"
            class="min-w-0 flex-1 justify-start rounded-2xl"
            @click="isDatePickerOpen = true"
          >
            <span class="truncate">
              {{ formattedDates }}
            </span>
          </UButton>

          <UButton
            v-if="hasSelectedDates"
            color="neutral"
            variant="outline"
            size="lg"
            square
            icon="i-lucide-x"
            class="shrink-0 rounded-2xl"
            aria-label="Сбросить даты"
            @click="emit('updateDateRange', { startDate: null, endDate: null })"
          />
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-3">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          Пункт проката
        </p>

        <div class="flex gap-2">
          <USelect
            v-model="selectedRentalPointModel"
            :items="rentalPointOptions"
            value-key="value"
            label-key="label"
            placeholder="Выберите пункт"
            size="lg"
            class="min-w-0 flex-1"
          />

          <UButton
            v-if="hasSelectedRentalPoint"
            color="neutral"
            variant="outline"
            size="lg"
            square
            icon="i-lucide-x"
            class="shrink-0 rounded-2xl"
            aria-label="Сбросить пункт проката"
            @click="emit('updateRentalPoint', null)"
          />
        </div>
      </div>

      <div class="flex items-end justify-end">
        <UButton
          v-if="hasItems"
          color="neutral"
          variant="outline"
          size="lg"
          icon="i-lucide-trash-2"
          class="rounded-2xl"
          @click="emit('clearCart')"
        >
          Очистить корзину
        </UButton>
      </div>
    </div>

    <DatePickerModal
      v-model:open="isDatePickerOpen"
      v-model:dates="selectedDates"
    />
  </div>
</template>
