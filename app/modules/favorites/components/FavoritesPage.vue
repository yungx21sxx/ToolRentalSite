<script lang="ts" setup>
import SiteModeSwitch from '~/common/ui/menu/components/SiteModeSwitch.vue'
import ProductCard from '~/common/ui/product/ProductCard.vue'
import { useFavoritesPage } from '../composables/useFavoritesPage'

const {
  isSale,
  breadcrumbItems,
  formattedDates,
  selectedRentalPoint,
  savedIds,
  catalogTo,
  isLoading,
  errorMessage,
  missingProductIds,
  rentItems,
  saleItems,
  buildProductLink,
  removeMissingFavorites
} = await useFavoritesPage()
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
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
              Избранное
            </h1>
            <SiteModeSwitch />
          </div>
          <p class="text-sm text-muted">
            {{ isSale ? 'Сохраняйте товары магазина и возвращайтесь к ним позже.' : 'Сохраняйте интересные товары и возвращайтесь к ним позже.' }}
          </p>
        </div>

        <div
          v-if="!isSale"
          class="rounded-2xl border border-default bg-default p-4 text-sm"
        >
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
        class="rounded-2xl border border-error/30 bg-error/5 p-4 text-sm text-error"
      >
        {{ errorMessage }}
      </div>

      <div
        v-if="missingProductIds.length"
        class="rounded-2xl border border-warning/30 bg-warning/5 p-4"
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
        v-if="isLoading && !(isSale ? saleItems.length : rentItems.length)"
        class="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 xl:grid-cols-4"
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
        v-else-if="!savedIds.length"
        class="rounded-2xl border border-dashed border-default bg-default p-8 text-center"
      >
        <h2 class="text-xl font-semibold text-highlighted">
          В избранном пока пусто
        </h2>
        <p class="mt-2 text-sm text-muted">
          Добавляйте товары с карточек каталога и со страницы товара.
        </p>
        <div class="mt-5 flex justify-center">
          <UButton
            :to="catalogTo"
            size="md"
            class="rounded-2xl"
          >
            {{ isSale ? 'Перейти в магазин' : 'Перейти в каталог' }}
          </UButton>
        </div>
      </div>

      <div
        v-else
        class="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 xl:grid-cols-4"
      >
        <template v-if="isSale">
          <ProductCard
            v-for="item in saleItems"
            :key="item.id"
            :product="item"
            price-unit="item"
          />
        </template>
        <template v-else>
          <ProductCard
            v-for="item in rentItems"
            :key="item.id"
            :product="item"
            :to="buildProductLink(item.id)"
          />
        </template>
      </div>
    </UContainer>
  </section>
</template>
