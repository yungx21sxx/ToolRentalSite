<script lang="ts" setup>
import type { FavoritesResponse } from '#shared/types/client/response/favorites.response'

import { storeToRefs } from 'pinia'
import { computed, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'
import { useCartStore } from '~/common/stores/cart'
import { useFavoritesStore } from '~/common/stores/favorites'
import { useRentalPointStore } from '~/common/stores/rental-point'
import ProductCard from '~/common/ui/product/ProductCard.vue'
import { formatDateRange } from '~/common/utils/dates'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

const favoritesStore = useFavoritesStore()
const cartStore = useCartStore()
const rentalPointStore = useRentalPointStore()

const { endDate, orderType, startDate } = storeToRefs(cartStore)
const { uuids } = storeToRefs(favoritesStore)
const { selectedRentalPoint, selectedRentalPointId } = storeToRefs(rentalPointStore)

const isLoading = ref(false)
const errorMessage = ref<string | null>(null)
const missingProductIds = ref<string[]>([])
const items = ref<FavoritesResponse['items']>([])

const breadcrumbItems = [
  {
    label: 'Главная',
    to: '/',
    icon: 'i-lucide-house'
  },
  {
    label: 'Избранное',
    to: '/favorites'
  }
]

useSeoMeta({
  title: 'Избранные товары',
  description: 'Список избранных товаров DuckПрокат. Сохраняйте интересные инструменты и быстро возвращайтесь к ним позже.',
  ogTitle: 'Избранные товары',
  ogDescription: 'Список избранных товаров DuckПрокат. Сохраняйте интересные инструменты и быстро возвращайтесь к ним позже.'
})

const formattedDates = computed(() => {
  return formatDateRange({
    startDate: startDate.value ? new Date(startDate.value) : null,
    endDate: endDate.value ? new Date(endDate.value) : null,
    emptyLabel: 'Даты не выбраны'
  })
})

function buildProductLink(productId: string) {
  return {
    path: `/product/${productId}`,
    query: buildProductRouteQueryFromBookingQuery({
      orderType: orderType.value,
      amount: 1,
      startDate: startDate.value,
      endDate: endDate.value,
      rentalPointId: selectedRentalPointId.value
    })
  }
}

function removeMissingFavorites() {
  for (const productId of missingProductIds.value) {
    favoritesStore.remove(productId)
  }
}

async function loadFavorites() {
  if (uuids.value.length === 0) {
    items.value = []
    missingProductIds.value = []
    errorMessage.value = null
    return
  }

  isLoading.value = true
  errorMessage.value = null

  try {
    const response = await apiFetch<FavoritesResponse>('/api/favorites', {
      method: 'POST',
      body: {
        uuids: uuids.value,
        startDate: startDate.value,
        endDate: endDate.value,
        rentalPointId: selectedRentalPointId.value
      }
    })

    items.value = response.items
    missingProductIds.value = response.missingProductIds
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось загрузить избранное'
  } finally {
    isLoading.value = false
  }
}

await loadFavorites()

watch(
  () => [
    JSON.stringify(uuids.value),
    startDate.value,
    endDate.value,
    selectedRentalPointId.value
  ],
  async () => {
    await loadFavorites()
  }
)
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />

      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div class="space-y-2">
          <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
            Избранное
          </h1>
          <p class="text-sm text-muted">
            Сохраняйте интересные товары и возвращайтесь к ним позже.
          </p>
        </div>

        <div class="rounded-2xl border border-default bg-default p-4 text-sm">
          <div class="space-y-1">
            <p class="text-muted">
              Даты: {{ formattedDates }}
            </p>
            <p class="text-muted">
              Пункт проката: {{ selectedRentalPoint?.label ?? 'Не выбран' }}
            </p>
          </div>
        </div>
      </div>

      <div
        v-if="errorMessage"
        class="rounded-3xl border border-error/30 bg-error/5 p-4 text-sm text-error"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="missingProductIds.length"
        class="rounded-3xl border border-warning/30 bg-warning/5 p-4"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-highlighted">
            Некоторые товары больше не существуют и не могут быть показаны в избранном.
          </p>

          <UButton
            color="neutral"
            variant="outline"
            class="rounded-2xl"
            @click="removeMissingFavorites"
          >
            Удалить отсутствующие
          </UButton>
        </div>
      </div>

      <div
        v-if="isLoading && !items.length"
        class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="overflow-hidden rounded-xl border border-default bg-default shadow-sm"
        >
          <div class="animate-pulse">
            <div class="h-[150px] w-full bg-elevated/60" />
            <div class="space-y-3 p-4">
              <div class="h-6 w-3/4 rounded-lg bg-elevated/60" />
              <div class="h-4 w-full rounded-lg bg-elevated/50" />
              <div class="h-4 w-2/3 rounded-lg bg-elevated/50" />
              <div class="h-10 w-full rounded-full bg-elevated/60" />
            </div>
          </div>
        </div>
      </div>

      <div
        v-else-if="!uuids.length"
        class="rounded-3xl border border-dashed border-default bg-default p-8 text-center"
      >
        <h2 class="text-xl font-semibold text-highlighted">
          В избранном пока пусто
        </h2>
        <p class="mt-2 text-sm text-muted">
          Добавляйте товары с карточек каталога и со страницы товара.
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
        class="grid gap-2 md:gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
      >
        <ProductCard
          v-for="item in items"
          :key="item.id"
          :product="item"
          :to="buildProductLink(item.id)"
        />
      </div>
    </UContainer>
  </section>
</template>
