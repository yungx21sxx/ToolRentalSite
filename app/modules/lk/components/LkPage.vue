<script lang="ts" setup>
import type { LkOrdersResponse } from '#shared/types/client/response/lk-order.response'
import type { LkPurchasesResponse } from '#shared/types/client/response/lk-purchase.response'

import { computed } from 'vue'

import { apiFetch } from '~/common/api/client'
import SiteModeSwitch from '~/common/ui/menu/components/SiteModeSwitch.vue'
import { useLkCabinet } from '../composables/useLkCabinet'
import LkListState from './LkListState.vue'
import LkOrderCard from './LkOrderCard.vue'
import LkProfileForm from './LkProfileForm.vue'
import LkPurchaseCard from './LkPurchaseCard.vue'

const { isSale, breadcrumbItems } = useLkCabinet()

const ordersState = useAsyncData('lk-orders', () => apiFetch<LkOrdersResponse>('/api/lk/orders'))
const purchasesState = useAsyncData('lk-purchases', () => apiFetch<LkPurchasesResponse>('/api/lk/purchases'))

const orders = computed(() => ordersState.data.value?.items ?? [])
const purchases = computed(() => purchasesState.data.value?.items ?? [])

await Promise.all([ordersState, purchasesState])

const { pending, error, refresh } = ordersState
const {
  pending: purchasesPending,
  error: purchasesError,
  refresh: refreshPurchases
} = purchasesState
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />

      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
            Личный кабинет
          </h1>
          <SiteModeSwitch />
        </div>
        <p class="text-sm text-muted">
          {{ isSale ? 'Здесь можно менять данные профиля и отслеживать покупки.' : 'Здесь можно менять данные профиля и отслеживать аренды.' }}
        </p>
      </div>

      <LkProfileForm />

      <LkListState
        v-if="!isSale"
        :pending="pending"
        :has-items="orders.length > 0"
        :has-error="Boolean(error)"
        error-title="Не удалось загрузить заказы"
        empty-title="Заказов пока нет"
        empty-text="После оформления заявки она появится здесь, и вы сможете отслеживать ее статус."
        empty-to="/catalog"
        empty-action="Перейти в каталог"
        detailed-skeleton
        @refresh="refresh()"
      >
        <LkOrderCard
          v-for="order in orders"
          :key="order.id"
          :order="order"
        />
      </LkListState>

      <LkListState
        v-else
        :pending="purchasesPending"
        :has-items="purchases.length > 0"
        :has-error="Boolean(purchasesError)"
        error-title="Не удалось загрузить покупки"
        empty-title="Покупок пока нет"
        empty-text="После оформления покупки она появится здесь."
        empty-to="/shop"
        empty-action="Перейти в магазин"
        @refresh="refreshPurchases()"
      >
        <LkPurchaseCard
          v-for="order in purchases"
          :key="order.id"
          :order="order"
        />
      </LkListState>
    </UContainer>
  </section>
</template>
