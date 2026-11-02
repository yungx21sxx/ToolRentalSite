<script lang="ts" setup>
import { storeToRefs } from 'pinia'

import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import ProductAdmin from '~/modules/product/components/ProductAdmin.vue'
import ProductBookingForm from '~/modules/product/components/ProductBookingForm.vue'
import ProductDescription from '~/modules/product/components/ProductDescription.vue'
import ProductOverviewCard from '~/modules/product/components/ProductOverviewCard.vue'
import ProductPhotoGallery from '~/modules/product/components/ProductPhotoGallery.vue'
import ProductSimilarCarousel from '~/modules/product/components/ProductSimilarCarousel.vue'
import { useProductPage } from '~/modules/product/composables/useProductPage'
import { useProductSeo } from '~/modules/product/composables/useProductSeo'
import { useProductStore } from '~/modules/product/stores/product'

const { breadcrumbItems } = useProductSeo()
const {
  datesChangeInCartConfirmModal,
  datesChangeInCartConfirm,
  watchBookingQuery
} = await useProductPage()

watchBookingQuery()
const { isMobile } = useDevice()
const { item: product } = storeToRefs(useProductStore())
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
              :product-name="product.name"
              :cover-photo="product.photo"
              :photos="product.photos"
            />
            <ProductOverviewCard />
            <ProductBookingForm v-if="isMobile" />
            <ProductDescription />
          </div>

          <aside class="xl:sticky xl:top-32 xl:self-start">
            <ProductBookingForm v-if="!isMobile" />
          </aside>
        </div>

        <ProductSimilarCarousel />
      </div>
    </UContainer>
    <ConfirmOperationModal
      v-model:open="datesChangeInCartConfirmModal"
      :operation="datesChangeInCartConfirm"
    />
  </section>
</template>
