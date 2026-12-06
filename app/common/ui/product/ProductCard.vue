<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router'
import type { CatalogProductResponseItem } from '#shared/types/client/response/catalog.response'
import type { ShopSimilarProductItem } from '#shared/types/client/response/shop-product.response'

import { computed } from 'vue'

import { useFavoritesStore } from '~/common/stores/favorites'
import { useShopFavoritesStore } from '~/common/stores/shop-favorites'
import { formatPrice } from '~/common/utils/prices'

const props = withDefaults(defineProps<{
  product: CatalogProductResponseItem | ShopSimilarProductItem
  to?: RouteLocationRaw
  priceUnit?: 'day' | 'item'
}>(), {
  priceUnit: 'day'
})

const rentFavorites = useFavoritesStore()
const shopFavorites = useShopFavoritesStore()
const isSale = computed(() => props.priceUnit === 'item')
const favoritesStore = computed(() => isSale.value ? shopFavorites : rentFavorites)

const imageSrc = computed(() => props.product.photo || '')

const productHref = computed(() => {
  if (props.to) {
    return props.to
  }

  return isSale.value ? `/shop/product/${props.product.id}` : `/product/${props.product.id}`
})

const price = computed(() => {
  if ('salePrice' in props.product && isSale.value) {
    return props.product.salePrice
  }

  return 'dailyPrice' in props.product ? props.product.dailyPrice : 0
})

const totalPrice = computed(() => {
  return 'totalPrice' in props.product ? props.product.totalPrice : 0
})

const showTotalPrice = computed(() => {
  return 'rentalDays' in props.product && props.product.rentalDays > 1
})

const isFavorite = computed(() => {
  return favoritesStore.value.has(props.product.id)
})

const availabilityLabel = computed(() => {
  return props.product.isAvailable ? 'В наличии' : 'Нет в наличии'
})

const availabilityClasses = computed(() => {
  return props.product.isAvailable
    ? 'bg-[#76b82a]/10 text-[#5d9721] ring-1 ring-inset ring-[#76b82a]/20'
    : 'bg-error/10 text-error ring-1 ring-inset ring-error/20'
})

function toggleFavorite() {
  favoritesStore.value.toggle(props.product.id)
}
</script>

<template>
  <article
    class="group flex h-full flex-col overflow-hidden rounded-2xl border border-default bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
  >
    <div class="relative">
      <NuxtLink :to="productHref" class="block overflow-hidden">
        <div class="relative">
          <img
            v-if="imageSrc" :src="imageSrc" :alt="product.name"
            class="h-[142px] w-full object-contain transition-transform duration-500 group-hover:scale-[1.04] sm:h-[150px] xl:h-[190px]"
            loading="lazy"
          >
          <div
            v-else
            class="relative flex h-[142px] w-full flex-col items-center justify-center gap-2 overflow-hidden bg-[#f7f4f2] sm:h-[150px] xl:h-[190px]"
          >
            <div class="absolute size-24 rounded-full bg-primary/15 blur-2xl" />
            <div
              class="relative flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-white/90 shadow-sm"
            >
              <UIcon name="i-lucide-image" class="size-7 text-primary" />
            </div>
            <span class="relative text-xs font-medium text-muted">нет фото</span>
          </div>

          <div
            v-if="imageSrc"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 via-black/10 to-transparent"
          />
        </div>
      </NuxtLink>

      <div class="absolute left-2 top-2">
        <span
          class="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium backdrop-blur-sm"
          :class="availabilityClasses"
        >
          <span class="size-1.5 rounded-full bg-current" />
          {{ availabilityLabel }}
        </span>
      </div>

      <UButton
        :color="isFavorite ? 'primary' : 'neutral'" :variant="isFavorite ? 'soft' : 'outline'" square
        :icon="isFavorite ? 'i-lucide-heart-off' : 'i-lucide-heart'"
        class="absolute right-2 top-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm md:h-9 md:w-9"
        :aria-label="isFavorite ? 'Удалить из избранного' : 'Добавить в избранное'"
        @click.stop.prevent="toggleFavorite"
      />
    </div>

    <div class="flex flex-1 flex-col p-3 md:p-3">
      <p class="text-[9px] uppercase tracking-[0.08em] text-dimmed md:text-[10px]">
        Артикул: {{ product.SKU }}
      </p>

      <NuxtLink :to="productHref" class="mt-1">
        <h3
          class="line-clamp-2 text-sm font-semibold leading-5 text-highlighted transition-colors group-hover:text-primary md:text-[16px] md:leading-6"
        >
          {{ product.name }}
        </h3>
      </NuxtLink>

      <div class="mt-auto pt-2 md:pt-3">
        <div class="flex items-end justify-between gap-3">
          <div class="min-w-0">
            <p class="text-[10px] uppercase tracking-[0.08em] text-muted">
              {{ priceUnit === 'item' ? 'Цена' : 'Цена за сутки' }}
            </p>
            <p class="mt-1 text-base font-semibold leading-none text-highlighted md:text-[17px]">
              {{ formatPrice(price) }}
              <span class="text-xs font-medium text-muted md:text-sm">{{ priceUnit === 'item' ? 'руб' : 'руб/сут'
              }}</span>
            </p>
          </div>

          <UIcon
            name="i-lucide-arrow-up-right"
            class="size-4 shrink-0 text-dimmed transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          />
        </div>

        <p v-if="showTotalPrice" class="mt-2 text-xs text-muted md:text-sm">
          Итого: {{ formatPrice(totalPrice) }} руб
        </p>
      </div>

      <NuxtLink
        :to="productHref"
        class="mt-2 h-[30px] inline-flex items-center justify-center rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:mt-4"
      >
        {{ isSale ? 'Купить' : 'Подробнее' }}
      </NuxtLink>
    </div>
  </article>
</template>
