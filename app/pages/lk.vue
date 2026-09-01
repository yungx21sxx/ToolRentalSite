<script lang="ts" setup>
import type { LkOrderResponse, LkOrdersResponse, LkOrderStatus, LkOrderType } from '#shared/types/client/response/lk-order.response'

import { computed } from 'vue'
import { SCOPES } from '#shared/auth/scopes'

import { apiFetch } from '~/common/api/client'
import { formatDateRange } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'

definePageMeta({
  requiredScopes: [SCOPES.AUTH]
})

useSeoMeta({
  title: 'Личный кабинет',
  description: 'Личный кабинет DuckПрокат. Отслеживайте статусы заявок, состав заказов и историю аренд.',
  ogTitle: 'Личный кабинет',
  ogDescription: 'Личный кабинет DuckПрокат. Отслеживайте статусы заявок, состав заказов и историю аренд.'
})

const breadcrumbItems = [
  {
    label: 'Главная',
    to: '/',
    icon: 'i-lucide-house'
  },
  {
    label: 'Личный кабинет',
    to: '/lk'
  }
]

const statusMap: Record<LkOrderStatus, { label: string, className: string }> = {
  Pending: {
    label: 'Ожидает подтверждения',
    className: 'border-warning/30 bg-warning/10 text-warning'
  },
  Confirmed: {
    label: 'Подтвержден',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Active: {
    label: 'Активен',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Cancelled: {
    label: 'Отменен',
    className: 'border-error/30 bg-error/10 text-error'
  },
  Completed: {
    label: 'Завершен',
    className: 'border-success/30 bg-success/10 text-success'
  },
  Overdue: {
    label: 'Просрочен',
    className: 'border-error/30 bg-error/10 text-error'
  }
}

const orderTypeMap: Record<LkOrderType, string> = {
  Delivery: 'Доставка',
  SelfPickup: 'Самовывоз'
}

function getStatusMeta(status: LkOrderStatus | string) {
  return statusMap[status as LkOrderStatus] ?? {
    label: status,
    className: 'border-default bg-neutral-100 text-muted'
  }
}

function getOrderTypeLabel(type: LkOrderType | string) {
  return orderTypeMap[type as LkOrderType] ?? type
}

function formatOrderDates(order: LkOrderResponse) {
  return formatDateRange({
    startDate: new Date(order.startDate),
    endDate: new Date(order.endDate),
    emptyLabel: 'Даты не выбраны',
    month: 'long'
  })
}

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData('lk-orders', () => apiFetch<LkOrdersResponse>('/api/lk/orders'))

const orders = computed(() => data.value?.items ?? [])
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />

      <div class="flex flex-col gap-2">
        <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Личный кабинет
        </h1>
        <p class="text-sm text-muted">
          Здесь можно отслеживать созданные заявки и состав каждого заказа.
        </p>
      </div>

      <div
        v-if="pending && !orders.length"
        class="space-y-4"
      >
        <div
          v-for="index in 3"
          :key="index"
          class="rounded-3xl border border-default bg-default p-5 shadow-sm"
        >
          <div class="animate-pulse space-y-4">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="space-y-2">
                <div class="h-6 w-44 rounded-lg bg-elevated/60" />
                <div class="h-4 w-52 rounded-lg bg-elevated/50" />
              </div>
              <div class="h-8 w-40 rounded-full bg-elevated/60" />
            </div>
            <div class="grid gap-3 md:grid-cols-3">
              <div class="h-20 rounded-2xl bg-elevated/50" />
              <div class="h-20 rounded-2xl bg-elevated/50" />
              <div class="h-20 rounded-2xl bg-elevated/50" />
            </div>
            <div class="h-28 rounded-2xl bg-elevated/50" />
          </div>
        </div>
      </div>

      <div
        v-else-if="error"
        class="rounded-3xl border border-error/30 bg-error/5 p-5"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="space-y-1">
            <h2 class="text-lg font-semibold text-highlighted">
              Не удалось загрузить заказы
            </h2>
            <p class="text-sm text-muted">
              Попробуйте обновить список немного позже.
            </p>
          </div>

          <UButton
            color="neutral"
            variant="outline"
            class="rounded-2xl"
            @click="refresh()"
          >
            Обновить
          </UButton>
        </div>
      </div>

      <div
        v-else-if="!orders.length"
        class="rounded-3xl border border-dashed border-default bg-default p-8 text-center"
      >
        <h2 class="text-xl font-semibold text-highlighted">
          Заказов пока нет
        </h2>
        <p class="mt-2 text-sm text-muted">
          После оформления заявки она появится здесь, и вы сможете отслеживать ее статус.
        </p>
        <div class="mt-5 flex justify-center">
          <UButton
            to="/catalog"
            size="lg"
            class="rounded-2xl"
          >
            Перейти в каталог
          </UButton>
        </div>
      </div>

      <div
        v-else
        class="space-y-4"
      >
        <article
          v-for="order in orders"
          :key="order.id"
          class="rounded-3xl border border-default bg-default p-4 shadow-sm sm:p-5"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-2">
              <span
                class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
                :class="getStatusMeta(order.status).className"
              >
                {{ getStatusMeta(order.status).label }}
              </span>
              <span class="truncate text-xs font-medium text-muted">
                #{{ order.id.slice(0, 8) }}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-right text-xs font-medium text-muted">
                Создан {{ formatCreatedAt(order.createdAt) }}
              </span>
            </div>
          </div>

          <div class="mt-4 space-y-0.5">
            <h2 class="text-base font-semibold text-highlighted">
              Заказ №{{ order.id }}
            </h2>
          </div>

          <div class="mt-2 grid gap-3 border-t border-default pt-4 sm:grid-cols-2">
            <div class="space-y-1">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Период
              </p>
              <p class="text-sm font-medium text-highlighted">
                {{ formatOrderDates(order) }}
              </p>
              <p class="text-xs text-muted">
                {{ order.rentalDays }} сут.
              </p>
            </div>

            <div class="space-y-1">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Тип
              </p>
              <p class="line-clamp-2 text-sm font-medium text-highlighted">
                {{ getOrderTypeLabel(order.type) }}
              </p>
            </div>
          </div>

          <div class="mt-2 space-y-1 border-t border-default pt-2">
            <p class="text-[11px] uppercase tracking-wide text-muted">
              {{ order.type === 'Delivery' ? 'Адрес доставки' : 'Пункт выдачи' }}
            </p>
            <p class="line-clamp-2 text-sm font-medium text-highlighted">
              {{ order.type === 'Delivery' ? (order.deliveryAddress || 'Адрес не указан') : order.pickupPoint.address }}
            </p>
            <p
              v-if="order.type !== 'Delivery'"
              class="text-xs text-muted"
            >
              {{ order.pickupPoint.phone || 'Телефон уточняется' }}
            </p>
          </div>

          <div class="mt-2 space-y-1 border-t border-default pt-2">
            <div class="flex items-center justify-between gap-3">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Товары
              </p>
              <span class="text-xs text-muted">
                {{ order.items.length }} поз.
              </span>
            </div>
            <div
              v-if="order.items.length"
              class="space-y-1.5"
            >
              <div
                v-for="item in order.items"
                :key="`${order.id}-${item.productId}`"
                class="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
              >
                <div class="flex min-w-0 items-center gap-3">
                  <img
                    :src="item.photo || '/product-mock.png'"
                    :alt="item.name"
                    class="h-12 w-12 shrink-0 rounded-2xl border border-default object-cover"
                    loading="lazy"
                  >
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-highlighted">
                      {{ item.name }}
                    </p>
                    <p class="truncate text-xs text-muted">
                      Артикул: {{ item.SKU }} · {{ item.quantity }} шт.
                    </p>
                  </div>
                </div>
                <p class="shrink-0 text-sm font-medium text-highlighted">
                  {{ formatPrice(item.totalPrice) }} ₽
                </p>
              </div>
            </div>
          </div>

          <div class="mt-2 flex items-end justify-between gap-3 border-t border-default pt-2">
            <div class="space-y-1">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Итого
              </p>
              <div
                v-if="order.saleAmount > 0"
                class="space-y-1"
              >
                <p class="text-sm font-medium text-muted line-through">
                  {{ formatPrice(order.totalCost) }} ₽
                </p>
                <p class="text-[18px] font-semibold text-highlighted">
                  {{ formatPrice(order.saleTotalCost) }} ₽
                </p>
                <p class="text-xs text-muted">
                  Скидка {{ order.saleAmount }}%
                </p>
              </div>
              <p
                v-else
                class="text-[18px] font-semibold text-highlighted"
              >
                {{ formatPrice(order.totalCost) }} ₽
              </p>
            </div>

            <div class="text-right">
              <p class="text-xs text-muted">
                Залог
              </p>
              <p class="text-sm font-medium text-highlighted">
                {{ formatPrice(order.totalDeposit) }} ₽
              </p>
            </div>
          </div>

          <div
            v-if="order.extraServices.length"
            class="mt-2 space-y-1 border-t border-default pt-2"
          >
            <div class="flex items-center justify-between gap-3">
              <p class="text-[11px] uppercase tracking-wide text-muted">
                Доп. услуги
              </p>
              <span class="text-xs text-muted">
                {{ order.extraServices.length }} поз.
              </span>
            </div>
            <div class="space-y-1.5">
              <div
                v-for="(service, serviceIndex) in order.extraServices"
                :key="`${order.id}-service-${serviceIndex}`"
                class="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-3 py-2"
              >
                <span class="truncate text-sm text-highlighted">
                  {{ service.name }}
                </span>
                <span class="shrink-0 text-sm font-medium text-highlighted">
                  {{ formatPrice(service.price) }} ₽
                </span>
              </div>
            </div>
          </div>

          <div
            v-if="order.comment"
            class="mt-2 space-y-1 border-t border-default pt-2"
          >
            <p class="text-[11px] uppercase tracking-wide text-muted">
              Комментарий к заказу
            </p>
            <p class="text-sm text-highlighted">
              {{ order.comment }}
            </p>
          </div>
        </article>
      </div>
    </UContainer>
  </section>
</template>
