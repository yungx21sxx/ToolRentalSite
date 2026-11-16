<script lang="ts" setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'

import { useSiteStore } from '~/common/stores/site'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import ProductDescription from '~/common/ui/product/ProductDescription.vue'
import ProductPhotoGallery from '~/common/ui/product/ProductPhotoGallery.vue'
import { useProductPage } from '../composables/useProductPage'
import { useProductSeo } from '../composables/useProductSeo'
import { useProductStore } from '../stores/product'
import ProductAdmin from './ProductAdmin.vue'
import ProductBookingForm from './ProductBookingForm.vue'
import ProductBuyForm from './ProductBuyForm.vue'
import ProductChannelCard from './ProductChannelCard.vue'
import ProductOverviewCard from './ProductOverviewCard.vue'
import ProductSimilarCarousel from './ProductSimilarCarousel.vue'

const { breadcrumbItems } = useProductSeo()
const {
  datesChangeInCartConfirmModal,
  datesChangeInCartConfirm,
  watchBookingQuery
} = await useProductPage()

watchBookingQuery()
const { isMobile } = useDevice()
const { mode } = storeToRefs(useSiteStore())
const { item: product } = storeToRefs(useProductStore())
const hasPhotos = computed(() => {
  if (!product.value) {
    return false
  }

  return product.value.photos.length > 0 || Boolean(product.value.photo)
})

const channelCard = computed(() => {
  const value = product.value

  if (!value) {
    return null
  }

  if (mode.value === 'sale' && 'rentStock' in value && !value.forSale) {
    return {
      title: 'Только аренда',
      description: 'В магазине этот инструмент не продаётся.',
      priceLabel: 'Аренда',
      price: value.dailyPrice,
      priceSuffix: 'руб/сут',
      stock: value.rentStock,
      pointsTitle: 'Где взять',
      points: value.rentalPoints,
      to: `/product/${value.id}`,
      action: 'Перейти к аренде',
      icon: 'i-lucide-calendar-days'
    }
  }

  if (mode.value === 'rent' && 'deposit' in value && !value.forRent) {
    return {
      title: 'Только продажа',
      description: 'В прокат этот инструмент не сдают.',
      priceLabel: 'Цена',
      price: value.salePrice,
      priceSuffix: 'руб',
      stock: value.saleStock,
      pointsTitle: 'Где купить',
      points: value.salePoints,
      to: `/shop/product/${value.id}`,
      action: 'Перейти в магазин',
      icon: 'i-lucide-shopping-bag'
    }
  }

  return null
})
</script>

<template>
  <section class="bg-neutral-50 py-6 sm:py-8">
    <UContainer class="space-y-6">
      <UBreadcrumb
        :items="breadcrumbItems"
        color="neutral"
      />
      <ProductAdmin />

      <div
        v-if="product"
        class="space-y-6"
      >
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div class="space-y-6">
            <ProductPhotoGallery
              v-if="hasPhotos"
              :product-name="product.name"
              :cover-photo="product.photo"
              :photos="product.photos"
            />
            <div
              v-else
              class="relative flex h-[150px] flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border border-default bg-[#f7f4f2] xl:h-[190px]"
            >
              <div class="absolute size-24 rounded-full bg-primary/15 blur-2xl" />
              <div
                class="relative flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-white/90 shadow-sm"
              >
                <UIcon name="i-lucide-image" class="size-7 text-primary" />
              </div>
              <span class="relative text-xs font-medium text-muted">нет фото</span>
            </div>
            <ProductOverviewCard />
            <ProductChannelCard
              v-if="isMobile && channelCard"
              v-bind="channelCard"
            />
            <ProductBuyForm v-else-if="isMobile && mode === 'sale'" />
            <ProductBookingForm v-else-if="isMobile" />
            <ProductDescription
              :html="product.descriptionHTML"
              :note="channelCard || mode === 'sale' ? 'Основная информация по инструменту.' : 'Основная информация по инструменту и условиям аренды.'"
            />
          </div>

          <aside class="xl:sticky xl:top-32 xl:self-start">
            <ProductChannelCard
              v-if="!isMobile && channelCard"
              v-bind="channelCard"
            />
            <ProductBuyForm v-else-if="!isMobile && mode === 'sale'" />
            <ProductBookingForm v-else-if="!isMobile" />
          </aside>
        </div>

        <ProductSimilarCarousel />
      </div>
    </UContainer>
    <ConfirmOperationModal
      v-if="mode !== 'sale'"
      v-model:open="datesChangeInCartConfirmModal"
      :operation="datesChangeInCartConfirm"
    />
  </section>
</template>
