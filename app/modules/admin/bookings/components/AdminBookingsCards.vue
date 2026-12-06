<script lang="ts" setup>
import type {
  AdminBookingTableMetaResponse,
  AdminBookingTableRowResponse
} from '#shared/types/admin/response/booking-table.response'

import { formatPrice } from '~/common/utils/prices'
import { bookingStatusMap } from '../constants/booking-table'
import {
  formatDate,
  formatShortDate,
  formatShortDateTime,
  getBookingTypeLabel,
  getCustomerInitials,
  getReturnLabel
} from '../utils/booking-display'

defineProps<{
  rows: AdminBookingTableRowResponse[]
  page: number
  meta: AdminBookingTableMetaResponse
  generatingBookingId: string | null
}>()

const emit = defineEmits<{
  'generateContract': [booking: AdminBookingTableRowResponse]
  'update:page': [page: number]
}>()
</script>

<template>
  <div class="min-w-0 space-y-4">
    <div
      v-if="!rows.length"
      class="rounded-2xl border border-default bg-default p-8 text-center text-sm text-muted shadow-sm"
    >
      Брони не найдены
    </div>

    <div v-else class="grid w-full min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
      <article
        v-for="booking in rows" :key="booking.id"
        class="min-w-0 w-full overflow-hidden rounded-2xl border border-default bg-default p-4 shadow-sm sm:p-5"
      >
        <div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div class="flex min-w-0 max-w-full items-center gap-2">
            <span
              class="inline-flex min-w-0 max-w-full items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
              :class="bookingStatusMap[booking.status].className"
            >
              <span class="truncate">
                {{ bookingStatusMap[booking.status].label }}
              </span>
            </span>
            <span class="shrink-0 text-xs font-medium text-muted">
              #{{ booking.id.slice(0, 8) }}
            </span>
          </div>

          <span class="text-xs font-medium text-muted">
            {{ getReturnLabel(booking.endDate) }}
          </span>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-semibold text-primary"
          >
            {{ getCustomerInitials(booking.userFullName) }}
          </div>

          <div class="min-w-0 space-y-0.5">
            <NuxtLink
              v-if="booking.userId" :to="`/admin/users/${booking.userId}`"
              class="block truncate text-base font-semibold text-primary hover:underline"
            >
              {{ booking.userFullName }}
            </NuxtLink>
            <p v-else class="truncate text-base font-semibold text-highlighted">
              {{ booking.userFullName }}
            </p>
            <p class="truncate text-sm text-muted">
              {{ booking.phone }}
            </p>
            <p class="truncate text-xs text-muted">
              Создана: {{ formatDate(booking.createdAt) }}
            </p>
          </div>
        </div>

        <div class="mt-2 grid min-w-0 grid-cols-1 gap-3 border-t border-default pt-4 sm:grid-cols-2">
          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Период
            </p>
            <p class="break-words text-sm font-medium text-highlighted">
              {{ formatShortDateTime(booking.startDate) }} ->
              {{ formatShortDateTime(booking.endDate) }}
            </p>
          </div>

          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Тип
            </p>
            <p class="line-clamp-2 text-sm font-medium text-highlighted">
              {{ getBookingTypeLabel(booking.type) }}
            </p>
          </div>
        </div>

        <div class="mt-2 space-y-1 border-t border-default pt-2">
          <p class="text-[11px] uppercase tracking-wide text-muted">
            {{
              booking.type === "Delivery" ? "Адрес доставки" : "Пункт выдачи"
            }}
          </p>
          <p class="line-clamp-2 break-words text-sm font-medium text-highlighted">
            {{
              booking.type === "Delivery"
                ? booking.deliveryAddress || "Адрес не указан"
                : booking.pickupPointLabel
            }}
          </p>
        </div>

        <div class="mt-2 space-y-1 border-t border-default pt-2">
          <p class="text-[11px] uppercase tracking-wide text-muted">
            Товары
          </p>
          <div v-if="booking.products.length" class="space-y-1.5">
            <div v-for="product in booking.products" :key="`${booking.id}-${product.productId}`" class="w-full min-w-0">
              <NuxtLink
                :to="`/admin/product/${product.productId}`"
                class="block w-full min-w-0 truncate rounded-2xl bg-elevated px-3 py-2 text-sm text-primary transition-colors hover:bg-primary/5"
              >
                {{ product.productShortName }}
              </NuxtLink>
            </div>
          </div>
          <p v-else class="break-words text-sm text-muted">
            {{ booking.productShortName }}
          </p>
        </div>

        <div class="mt-2 flex min-w-0 flex-wrap items-end justify-between gap-3 border-t border-default pt-2">
          <div class="min-w-0 space-y-1">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Итого
            </p>
            <div v-if="booking.saleAmount > 0" class="space-y-1">
              <p class="text-sm font-medium text-muted line-through">
                {{ formatPrice(booking.totalCost) }} ₽
              </p>
              <p class="text-[18px] font-semibold text-highlighted">
                {{ formatPrice(booking.saleTotalCost) }} ₽
              </p>
              <p class="text-xs text-muted">
                Скидка {{ booking.saleAmount }}%
              </p>
            </div>
            <p v-else class="text-[18px] font-semibold text-highlighted">
              {{ formatPrice(booking.totalCost) }} ₽
            </p>
          </div>

          <div class="text-right">
            <p class="text-xs text-muted">
              Залог
            </p>
            <p class="text-sm font-medium text-highlighted">
              {{ formatPrice(booking.deposit) }} ₽
            </p>
            <p class="mt-1 text-xs text-muted">
              <span v-if="booking.closeDate">
                Закрыта {{ formatShortDate(booking.closeDate) }}
              </span>
              <span v-else>
                Активна до {{ formatShortDate(booking.endDate) }}
              </span>
            </p>
          </div>
        </div>

        <div v-if="booking.extraServices.length" class="mt-2 space-y-1 border-t border-default pt-2">
          <p class="text-[11px] uppercase tracking-wide text-muted">
            Доп. услуги
          </p>
          <div class="space-y-1.5">
            <div
              v-for="(service, serviceIndex) in booking.extraServices"
              :key="`${booking.id}-card-service-${serviceIndex}`"
              class="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
            >
              <span class="min-w-0 truncate text-sm text-highlighted">
                {{ service.name }}
              </span>
              <span class="shrink-0 text-sm font-medium text-highlighted">
                {{ formatPrice(service.price) }} ₽
              </span>
            </div>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-2 border-t border-default pt-4">
          <UButton
            color="neutral" variant="soft" size="xs" icon="i-lucide-file-text" class="rounded-full"
            :loading="generatingBookingId === booking.id" @click="emit('generateContract', booking)"
          >
            Договор
          </UButton>

          <UButton
            :to="`/admin/bookings/${booking.id}`" color="neutral" variant="soft" size="xs"
            icon="i-lucide-square-pen" class="rounded-full"
          >
            Редактировать
          </UButton>
        </div>
      </article>
    </div>

    <div
      class="flex min-w-0 flex-col gap-3 rounded-2xl border border-default bg-default px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-sm text-muted">
        Страница {{ meta.page }} из {{ meta.pageCount }}
      </p>

      <div class="min-w-0 max-w-full overflow-x-auto">
        <UPagination
          :page="page" :items-per-page="meta.pageSize" :total="meta.total"
          @update:page="emit('update:page', $event)"
        />
      </div>
    </div>
  </div>
</template>
