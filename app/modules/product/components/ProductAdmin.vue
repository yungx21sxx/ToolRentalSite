<script lang="ts" setup>
import type { ProductAdminSummaryResponse } from '#shared/types/admin/response/product-admin-summary.response'

import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { useRoute } from '#app'

import { apiFetch } from '~/common/api/client'
import { useAuth } from '~/common/auth/useAuth'
import { useSiteStore } from '~/common/stores/site'
import { formatNumericDate } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import AdminProductBookingsTable from '~/modules/admin/bookings/components/AdminProductBookingsTable.vue'
import { saleOrderStatusMap } from '~/modules/admin/sale-orders/constants/sale-order-table'

const route = useRoute()
const authStore = useAuth()
const siteStore = useSiteStore()
const { mode } = storeToRefs(siteStore)
const channel = ref(mode.value)

const productUUID = computed(() => String(route.params.uuid ?? ''))
const isVisible = computed(() => authStore.isAdmin && Boolean(productUUID.value))

const { data, pending } = await useAsyncData(
  () => `product-admin-summary:${productUUID.value}`,
  () => {
    if (!authStore.isAdmin || !productUUID.value) {
      return Promise.resolve(null)
    }

    return apiFetch<ProductAdminSummaryResponse>(`/api/admin/product/${productUUID.value}/summary`)
  },
  {
    watch: [productUUID, () => authStore.isAdmin]
  }
)

const stats = computed(() => channel.value === 'sale' ? data.value?.sale : data.value?.rent)

const statItems = computed(() => {
  const summary = stats.value

  if (!summary) {
    return []
  }

  if (channel.value === 'sale') {
    return [
      { label: 'Заказов', value: String(summary.count) },
      { label: 'Единиц', value: String(summary.quantity) },
      { label: 'Заявок', value: String(summary.openCount) },
      { label: 'Выручка', value: `${formatPrice(summary.revenue)} ₽` }
    ]
  }

  return [
    { label: 'Броней', value: String(summary.count) },
    { label: 'Единиц', value: String(summary.quantity) },
    { label: 'Активных', value: String(summary.openCount) },
    { label: 'Сумма броней', value: `${formatPrice(summary.revenue)} ₽` }
  ]
})

function formatDate(value: string) {
  return formatNumericDate(value)
}
</script>

<template>
  <section
    v-if="isVisible"
    class="space-y-4"
  >
    <div
      class="inline-flex rounded-full bg-slate-100 p-0.5"
      role="group"
      aria-label="Админ аренды или продаж"
    >
      <button
        type="button"
        class="h-8 rounded-full px-3 text-sm font-medium transition"
        :class="channel === 'rent' ? 'bg-primary text-white shadow-sm' : 'text-slate-500 hover:text-slate-950'"
        :aria-pressed="channel === 'rent'"
        @click="channel = 'rent'"
      >
        Аренда
      </button>
      <button
        type="button"
        class="h-8 rounded-full px-3 text-sm font-medium transition"
        :class="channel === 'sale' ? 'bg-primary text-white shadow-sm' : 'text-slate-500 hover:text-slate-950'"
        :aria-pressed="channel === 'sale'"
        @click="channel = 'sale'"
      >
        Продажи
      </button>
    </div>

    <div class="rounded-3xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <p class="text-xs font-medium uppercase tracking-wide text-primary">
            Режим администратора
          </p>
          <h2 class="text-lg font-semibold text-highlighted">
            {{ channel === 'sale' ? 'Продажи товара' : 'Бронирования товара' }}
          </h2>
          <p class="text-sm text-muted">
            {{ channel === 'sale' ? 'Заказы, в которых этот товар покупали.' : 'Брони, в которых участвует этот товар.' }}
          </p>
        </div>

        <UButton
          :to="`/admin/product/${productUUID}`"
          color="primary"
          variant="soft"
          icon="i-lucide-pencil"
          class="rounded-2xl"
        >
          Редактировать товар
        </UButton>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          v-for="item in statItems"
          :key="item.label"
          class="rounded-2xl bg-default px-4 py-3 ring-1 ring-default"
        >
          <p class="text-xs font-medium uppercase tracking-wide text-muted">
            {{ item.label }}
          </p>
          <p class="mt-1 text-lg font-semibold text-highlighted">
            {{ pending ? '…' : item.value }}
          </p>
        </div>
      </div>
    </div>

    <AdminProductBookingsTable
      v-if="channel === 'rent'"
      :product-id="productUUID"
    />

    <div
      v-else
      class="rounded-3xl border border-default bg-default shadow-sm"
    >
      <div class="flex items-center justify-between gap-3 border-b border-default px-5 py-4">
        <h3 class="text-base font-semibold text-highlighted">
          Последние 10 заказов
        </h3>
        <p class="text-sm text-muted">
          {{ data?.sale.doneCount ?? 0 }} продано
        </p>
      </div>

      <div
        v-if="!data?.saleOrders.length"
        class="px-5 py-8 text-sm text-muted"
      >
        Заказов по этому товару пока нет.
      </div>

      <ul
        v-else
        class="divide-y divide-default"
      >
        <li
          v-for="order in data.saleOrders"
          :key="order.id"
          class="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0">
            <p class="font-medium text-highlighted">
              {{ order.customerName }}
            </p>
            <p class="text-sm text-muted">
              {{ formatDate(order.createdAt) }} · {{ order.phone }} · {{ order.pickupLabel }} · {{ order.quantity }} шт.
            </p>
          </div>

          <div class="flex items-center gap-3">
            <span
              class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
              :class="saleOrderStatusMap[order.status].className"
            >
              {{ saleOrderStatusMap[order.status].label }}
            </span>
            <span class="text-sm font-medium text-highlighted">
              {{ formatPrice(order.amount) }} ₽
            </span>
            <UButton
              :to="`/admin/sales/${order.id}`"
              color="neutral"
              variant="ghost"
              size="sm"
            >
              Открыть
            </UButton>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
