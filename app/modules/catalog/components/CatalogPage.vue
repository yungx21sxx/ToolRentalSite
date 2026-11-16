<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'

import { useCatalogStore } from '../stores/catalog'
import { useCatalogRouteSync } from '../composables/useCatalogRouteSync'
import { useCatalogSeo } from '../composables/useCatalogSeo'
import CatalogHeader from './CatalogHeader.vue'
import CatalogSubcategoryChips from './CatalogSubcategoryChips.vue'
import DesktopCategoriesSidebar from './DesktopCategoriesSidebar.vue'
import MobileCategoriesModal from './MobileCategoriesModal.vue'
import ProductsList from './ProductsList.vue'

const isMobileCategoriesOpen = ref(false)
const catalogStore = useCatalogStore()
const { isCategoriesLoaded, isLoading, isLoadingMore } = storeToRefs(catalogStore)
const isPanelHidden = computed(() => {
  return !isCategoriesLoaded.value || (isLoading.value && !isLoadingMore.value)
})

useCatalogSeo()
await useCatalogRouteSync()
</script>

<template>
  <div>
    <CatalogHeader />
    <section class="bg-neutral-50 py-6 sm:py-6">
      <UContainer class="space-y-6">
        <div class="xl:hidden">
          <UButton
            size="lg"
            icon="i-lucide-layout-grid"
            class="w-full justify-center rounded-full"
            @click="isMobileCategoriesOpen = true"
          >
            Выбрать категорию
          </UButton>
        </div>

        <div
          class="flex items-start gap-6 transition-opacity duration-300 ease-out"
          :class="isPanelHidden ? 'pointer-events-none opacity-0' : 'opacity-100'"
        >
          <DesktopCategoriesSidebar />

          <div class="min-w-0 flex-1 flex flex-col gap-4">
            <CatalogSubcategoryChips />

            <ProductsList />
          </div>
        </div>
      </UContainer>

      <MobileCategoriesModal v-model:open="isMobileCategoriesOpen" />
    </section>
  </div>
</template>
