<script lang="ts" setup>
import type { OrderType } from '#shared/types/client/dto/catalog-fetch.dto'
import type { RentalPoint } from '#shared/types/client/response/categories-init.response'

import { computed } from 'vue'
import { formatDateRange } from '~/common/utils/dates'

const props = defineProps<{
  orderType: OrderType
  startDate: string | null
  endDate: string | null
  selectedRentalPoint: RentalPoint | null
}>()

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: props.startDate ? new Date(props.startDate) : null,
    endDate: props.endDate ? new Date(props.endDate) : null,
    emptyLabel: 'Даты не выбраны',
    month: 'long'
  })
})

const isSelfPickup = computed(() => {
  return props.orderType === 'self-pickup'
})

const orderTypeLabel = computed(() => {
  return isSelfPickup.value ? 'Самовывоз' : 'Доставка'
})
</script>

<template>
  <div >
    <div class="space-y-4">
      <div class="flex items-start gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UIcon name="i-lucide-clipboard-list" class="size-5" />
        </span>
        <div class="space-y-1">
          <h2 class="text-xl font-semibold text-highlighted">
            Параметры заказа
          </h2>
          <p class="text-sm text-muted">
            На этом шаге параметры только для просмотра. Изменить их можно в корзине.
          </p>
        </div>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Даты аренды
        </p>
        <p class="mt-2 text-sm font-medium text-highlighted">
          {{ formattedDates }}
        </p>
      </div>

      <div class="rounded-2xl border border-default bg-neutral-50 p-4">
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Тип заказа
        </p>
        <p class="mt-2 text-sm font-medium text-highlighted">
          {{ orderTypeLabel }}
        </p>
      </div>

      <div
        v-if="isSelfPickup"
        class="rounded-2xl border border-default bg-neutral-50 p-4"
      >
        <p class="text-xs font-medium uppercase tracking-wide text-muted">
          Пункт проката
        </p>

        <div
          v-if="selectedRentalPoint"
          class="mt-2 space-y-1"
        >
          <p class="font-medium text-highlighted">
            {{ selectedRentalPoint.label }}
          </p>
          <p class="text-sm text-muted">
            {{ selectedRentalPoint.address }}
          </p>
        </div>

        <p
          v-else
          class="mt-2 text-sm text-muted"
        >
          Пункт проката не выбран.
        </p>
      </div>
    </div>
  </div>
</template>
