<script lang="ts" setup>
import type { CatalogProductResponseItem } from '#shared/types/client/response/catalog.response'
import type { ShopSimilarProductItem } from '#shared/types/client/response/shop-product.response'

import emblaCarouselVue from 'embla-carousel-vue'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSiteStore } from '~/common/stores/site'
import ProductCard from '~/common/ui/product/ProductCard.vue'
import { buildCatalogPath } from '~/modules/catalog/utils/catalog-dto'
import { useProductStore } from '~/modules/product/stores/product'
import { buildProductRouteQueryFromBookingQuery } from '~/modules/product/utils/product-query'

const productStore = useProductStore()
const { mode } = storeToRefs(useSiteStore())
const { similarProducts, bookingQuery, item: product } = storeToRefs(productStore)

const items = computed(() => similarProducts.value.items)
const rentItems = computed(() => {
  if (mode.value === 'sale') {
    return []
  }

  return items.value as CatalogProductResponseItem[]
})
const saleItems = computed(() => {
  if (mode.value !== 'sale') {
    return []
  }

  return items.value as ShopSimilarProductItem[]
})
const totalCount = computed(() => similarProducts.value.totalCount)
const categorySlug = computed(() => product.value?.subCategory.category.slug ?? '')
const subcategorySlug = computed(() => product.value?.subCategory.slug ?? '')
const catalogTo = computed(() => {
  if (mode.value === 'sale') {
    return buildCatalogPath(categorySlug.value, subcategorySlug.value, 'sale')
  }

  return {
    path: buildCatalogPath(categorySlug.value, subcategorySlug.value),
    query: buildProductRouteQueryFromBookingQuery(bookingQuery.value)
  }
})

const [emblaRef, emblaApi] = emblaCarouselVue(
  {
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true
  },
  [WheelGesturesPlugin()]
)

const canScrollPrev = ref(false)
const canScrollNext = ref(false)

function scrollPrev() {
  emblaApi.value?.scrollPrev()
}

function scrollNext() {
  emblaApi.value?.scrollNext()
}

function onSelect() {
  if (!emblaApi.value) {
    return
  }

  canScrollPrev.value = emblaApi.value.canScrollPrev()
  canScrollNext.value = emblaApi.value.canScrollNext()
}

onMounted(() => {
  if (!emblaRef.value || !emblaApi.value) {
    return
  }

  onSelect()
  emblaApi.value.on('select', onSelect)
  emblaApi.value.on('reInit', onSelect)
})

onBeforeUnmount(() => {
  if (!emblaApi.value) {
    return
  }

  emblaApi.value.off('select', onSelect)
  emblaApi.value.off('reInit', onSelect)
})

watch(
  () => items.value.length,
  () => {
    emblaApi.value?.reInit()
    onSelect()
  }
)
</script>

<template>
  <section v-if="items.length">
    <div class="mb-5 pt-8 space-y-1">
      <h2 class="text-xl font-semibold text-highlighted">
        Похожие товары
      </h2>
      <p class="text-sm text-muted">
        Еще инструменты из этой же категории.
      </p>
    </div>

    <div class="overflow-hidden">
      <div
        ref="emblaRef"
        class="overflow-hidden"
      >
        <div class="flex gap-4">
          <div
            v-for="item in saleItems"
            :key="item.id"
            class="min-w-0 flex-[0_0_50%] sm:flex-[0_0_calc(50%-0.5rem)] lg:flex-[0_0_calc(33.333%-0.75rem)] xl:flex-[0_0_calc(20%-0.75rem)]"
          >
            <ProductCard
              :product="item"
              price-unit="item"
            />
          </div>
          <div
            v-for="item in rentItems"
            :key="item.id"
            class="min-w-0 flex-[0_0_50%] sm:flex-[0_0_calc(50%-0.5rem)] lg:flex-[0_0_calc(33.333%-0.75rem)] xl:flex-[0_0_calc(20%-0.75rem)]"
          >
            <ProductCard
              :product="item"
              :to="{
                path: `/product/${item.id}`,
                query: buildProductRouteQueryFromBookingQuery(bookingQuery)
              }"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left"
          aria-label="Прокрутить похожие товары назад"
          :disabled="!canScrollPrev"
          class="rounded-full size-10 p-0 justify-center"
          @click="scrollPrev"
        />

        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-right"
          aria-label="Прокрутить похожие товары вперед"
          :disabled="!canScrollNext"
          class="rounded-full size-10 p-0 justify-center"
          @click="scrollNext"
        />
      </div>

      <UButton
        color="primary"
        variant="soft"
        trailing-icon="i-lucide-arrow-right"
        :to="catalogTo"
        class="justify-center rounded-full"
      >
        Смотреть все {{ totalCount }} товаров
      </UButton>
    </div>
  </section>
</template>
