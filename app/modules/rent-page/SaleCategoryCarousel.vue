<script lang="ts" setup>
import type { ShopHomeCategoryShelf } from '#shared/types/client/response/shop-product.response'

import emblaCarouselVue from 'embla-carousel-vue'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ProductCard from '~/common/ui/product/ProductCard.vue'

const props = defineProps<{
  category: ShopHomeCategoryShelf
}>()

const catalogTo = computed(() => `/shop/catalog/${props.category.slug}`)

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
  () => props.category.items.length,
  () => {
    emblaApi.value?.reInit()
    onSelect()
  }
)
</script>

<template>
  <section>
    <div class="mb-4 md:mb-6 flex items-center gap-3">
      <div
        class="flex md:size-10 size-9 shrink-0 items-center justify-center rounded-2xl border border-default bg-primary/10"
      >
        <img :src="`/categories-icons/${category.slug}.svg`" :alt="category.name" class="size-6 object-contain">
      </div>

      <h2 class="text-[18px] font-semibold tracking-tight text-highlighted sm:text-2xl">
        {{ category.name }}
      </h2>

      <div class="hidden h-px flex-1 bg-linear-to-r from-primary/25 via-primary/10 to-transparent sm:block" />
    </div>

    <div class="overflow-hidden">
      <div ref="emblaRef" class="overflow-hidden">
        <div class="flex gap-4">
          <div
            v-for="item in category.items" :key="item.id"
            class="min-w-0 flex-[0_0_50%] sm:flex-[0_0_calc(50%-0.5rem)] lg:flex-[0_0_calc(33.333%-0.75rem)] xl:flex-[0_0_calc(20%-0.75rem)]"
          >
            <ProductCard :product="item" price-unit="item" />
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <UButton
          color="neutral" variant="outline" icon="i-lucide-arrow-left" square
          :aria-label="`Прокрутить ${category.name} назад`" :disabled="!canScrollPrev"
          class="size-10 shrink-0 justify-center rounded-full p-0" @click="scrollPrev"
        />

        <UButton
          color="neutral" variant="outline" icon="i-lucide-arrow-right" square
          :aria-label="`Прокрутить ${category.name} вперед`" :disabled="!canScrollNext"
          class="size-10 shrink-0 justify-center rounded-full p-0" @click="scrollNext"
        />
        <UButton
          color="primary" variant="soft" trailing-icon="i-lucide-arrow-right" :to="catalogTo"
          class="justify-center rounded-full"
        >
          Смотреть все {{ category.totalCount }} товаров
        </UButton>
      </div>
    </div>
  </section>
</template>
