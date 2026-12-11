<script lang="ts" setup>
import type {
  AdminNotificationItemResponse,
  AdminNotificationListResponse,
  AdminNotificationTypeName
} from '#shared/types/admin/response/admin-notification.response'

import { ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { formatDateTime } from '~/common/utils/dates'

const open = defineModel<boolean>('open', {
  default: false
})

const items = ref<AdminNotificationItemResponse[]>([])
const pending = ref(false)
const errorMessage = ref('')

const typeLabels: Record<AdminNotificationTypeName, string> = {
  Booking: 'Новая аренда',
  SaleOrder: 'Новая продажа',
  OverdueBooking: 'Просроченная бронь'
}

function plainText(value: string) {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim()
}

function itemHref(item: AdminNotificationItemResponse) {
  if (item.bookingId) {
    return `/admin/bookings/${item.bookingId}`
  }

  if (item.saleOrderId) {
    return `/admin/sales/${item.saleOrderId}`
  }

  return null
}

function itemLinkLabel(item: AdminNotificationItemResponse) {
  return item.saleOrderId ? 'Открыть продажу' : 'Открыть бронь'
}

async function loadNotifications() {
  pending.value = true
  errorMessage.value = ''

  try {
    const response = await apiFetch<AdminNotificationListResponse>('/api/admin/notifications')
    items.value = response.items
  } catch (error) {
    items.value = []
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить уведомления.'
  } finally {
    pending.value = false
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    loadNotifications()
  }
})
</script>

<template>
  <USlideover
    v-model:open="open"
    side="right"
    title="Уведомления"
    description="Те же сообщения, что уходят в Telegram."
    :ui="{ content: 'max-w-md' }"
  >
    <template #body>
      <div
        v-if="pending"
        class="space-y-3"
      >
        <USkeleton
          v-for="index in 4"
          :key="index"
          class="h-28 rounded-2xl"
        />
      </div>

      <UAlert
        v-else-if="errorMessage"
        color="error"
        variant="soft"
        icon="i-lucide-circle-alert"
        :description="errorMessage"
      />

      <div
        v-else-if="!items.length"
        class="rounded-2xl border border-dashed border-default px-4 py-8 text-center text-sm text-muted"
      >
        Пока нет сохранённых уведомлений.
      </div>

      <div
        v-else
        class="space-y-3"
      >
        <article
          v-for="item in items"
          :key="item.id"
          class="rounded-2xl border border-default bg-default p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="text-sm font-medium text-highlighted">
              {{ typeLabels[item.type] }}
            </p>
            <p class="shrink-0 text-xs text-muted">
              {{ formatDateTime(item.createdAt) }}
            </p>
          </div>
          <p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {{ plainText(item.text) }}
          </p>
          <NuxtLink
            v-if="itemHref(item)"
            :to="itemHref(item) || ''"
            class="mt-3 inline-flex text-sm font-medium text-primary"
            @click="open = false"
          >
            {{ itemLinkLabel(item) }}
          </NuxtLink>
        </article>
      </div>
    </template>
  </USlideover>
</template>
