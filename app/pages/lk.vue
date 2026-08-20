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
          class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6"
        >
          <div class="space-y-5">
            <div class="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
              <div class="space-y-1">
                <h2 class="text-xl font-semibold text-highlighted">
                  Заказ №{{ order.id }}
                </h2>
                <p class="text-sm text-muted">
                  Создан {{ formatCreatedAt(order.createdAt) }}
                </p>
              </div>

              <span
                class="inline-flex w-fit items-center rounded-full border px-3 py-1 text-sm font-medium"
                :class="getStatusMeta(order.status).className"
              >
                {{ getStatusMeta(order.status).label }}
              </span>
            </div>

            <div class="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_280px]">
              <div class="rounded-2xl border border-default bg-neutral-50 p-4">
                <p class="text-xs font-medium uppercase tracking-wide text-muted">
                  Период аренды
                </p>
                <p class="mt-2 font-medium text-highlighted">
                  {{ formatOrderDates(order) }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ order.rentalDays }} сут.
                </p>
              </div>

              <div class="rounded-2xl border border-default bg-neutral-50 p-4">
                <p class="text-xs font-medium uppercase tracking-wide text-muted">
                  Тип получения
                </p>
                <p class="mt-2 font-medium text-highlighted">
                  {{ getOrderTypeLabel(order.type) }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ order.type === 'Delivery' ? 'Доставка по указанному адресу' : 'Самостоятельное получение в пункте проката' }}
                </p>
              </div>

              <div class="rounded-2xl border border-default bg-neutral-50 p-4">
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="text-muted">Товаров</span>
                  <span class="font-medium text-highlighted">{{ order.totalAmount }}</span>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3 text-sm">
                  <span class="text-muted">Аренда</span>
                  <span class="font-medium text-highlighted">{{ formatPrice(order.totalCost) }} руб</span>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3 text-sm">
                  <span class="text-muted">Залог</span>
                  <span class="font-medium text-highlighted">{{ formatPrice(order.totalDeposit) }} руб</span>
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-default bg-neutral-50 p-4">
              <p class="text-xs font-medium uppercase tracking-wide text-muted">
                {{ order.type === 'Delivery' ? 'Адрес доставки' : 'Пункт проката' }}
              </p>

              <template v-if="order.type === 'Delivery'">
                <p class="mt-2 font-medium text-highlighted">
                  {{ order.deliveryAddress || 'Адрес доставки не указан' }}
                </p>
              </template>

              <template v-else>
                <p class="mt-2 font-medium text-highlighted">
                  {{ order.pickupPoint.address }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ order.pickupPoint.phone || 'Телефон уточняется' }}
                </p>
              </template>
            </div>

            <div class="space-y-3">
              <div class="flex items-center justify-between gap-3">
                <h3 class="text-base font-semibold text-highlighted">
                  Состав заказа
                </h3>
                <span class="text-sm text-muted">
                  {{ order.items.length }} поз.
                </span>
              </div>

              <div class="space-y-3">
                <div
                  v-for="item in order.items"
                  :key="`${order.id}-${item.productId}`"
                  class="flex flex-col gap-3 rounded-2xl border border-default bg-neutral-50 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div class="flex min-w-0 items-start gap-3">
                    <img
                      :src="item.photo || '/product-mock.png'"
                      :alt="item.name"
                      class="h-20 w-20 shrink-0 rounded-2xl border border-default object-cover"
                      loading="lazy"
                    >

                    <div class="min-w-0 space-y-1">
                      <p class="font-medium text-highlighted break-words">
                        {{ item.name }}
                      </p>
                      <p class="text-sm text-muted break-words">
                        Артикул: {{ item.SKU }}
                      </p>
                      <p class="text-sm text-muted">
                        {{ formatPrice(item.dailyPrice) }} руб/сут
                      </p>
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-3 text-sm sm:w-[300px]">
                    <div>
                      <p class="text-muted">
                        Количество
                      </p>
                      <p class="mt-1 font-medium text-highlighted">
                        {{ item.quantity }} шт.
                      </p>
                    </div>
                    <div>
                      <p class="text-muted">
                        Итого
                      </p>
                      <p class="mt-1 font-medium text-highlighted">
                        {{ formatPrice(item.totalPrice) }} руб
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="order.comment"
              class="rounded-2xl border border-default bg-neutral-50 p-4"
            >
              <p class="text-xs font-medium uppercase tracking-wide text-muted">
                Комментарий к заказу
              </p>
              <p class="mt-2 text-sm text-highlighted">
                {{ order.comment }}
              </p>
            </div>
          </div>
        </article>
      </div>
    </UContainer>
  </section>
</template>
