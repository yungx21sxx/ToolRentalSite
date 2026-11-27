<script lang="ts" setup>
import { computed, ref, watch } from 'vue'

import { useCatalogCategoryNav } from '../composables/useCatalogCategoryNav'
import { useCatalogSelection } from '../composables/useCatalogSelection'

const PREVIEW_COUNT = 5

const { currentCategory, visibleSubcategories } = useCatalogSelection()
const { isSubCategoryActive, selectSubcategory, subcategoryRoute } = useCatalogCategoryNav()

const isExpanded = ref(false)

watch(
  () => currentCategory.value?.slug,
  () => {
    isExpanded.value = false
  }
)

const shownSubcategories = computed(() => {
  if (isExpanded.value) {
    return visibleSubcategories.value
  }

  return visibleSubcategories.value.slice(0, PREVIEW_COUNT)
})

const hasHiddenSubcategories = computed(() => {
  return visibleSubcategories.value.length > PREVIEW_COUNT
})
</script>

<template>
  <div
    v-if="currentCategory && visibleSubcategories.length > 0"
    class="pb-2"
  >
    <div class="flex flex-wrap gap-1.5 sm:hidden">
      <NuxtLink
        v-for="sub in shownSubcategories"
        :key="`mobile-${sub.slug}`"
        :to="subcategoryRoute(currentCategory.slug, sub.slug)"
        class="inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[14px] transition-colors"
        :class="isSubCategoryActive(currentCategory.slug, sub.slug)
          ? 'border-primary bg-primary/8 text-primary'
          : 'border-default bg-white text-highlighted'"
        :aria-current="isSubCategoryActive(currentCategory.slug, sub.slug) ? 'page' : undefined"
        @click.prevent="selectSubcategory(currentCategory.slug, sub.slug)"
      >
        {{ sub.name }}
      </NuxtLink>

      <UButton
        v-if="hasHiddenSubcategories"
        variant="ghost"
        size="xs"
        class="rounded-full"
        :icon="isExpanded ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
        @click="isExpanded = !isExpanded"
      >
        {{ isExpanded ? 'Свернуть' : 'Показать все' }}
      </UButton>
    </div>

    <div class="hidden flex-wrap gap-2 sm:flex">
      <NuxtLink
        v-for="sub in visibleSubcategories"
        :key="`desktop-${sub.slug}`"
        :to="subcategoryRoute(currentCategory.slug, sub.slug)"
        class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors"
        :class="isSubCategoryActive(currentCategory.slug, sub.slug)
          ? 'border-primary bg-primary/8 text-primary'
          : 'border-default bg-white text-highlighted hover:border-primary/30 hover:text-primary'"
        :aria-current="isSubCategoryActive(currentCategory.slug, sub.slug) ? 'page' : undefined"
        @click.prevent="selectSubcategory(currentCategory.slug, sub.slug)"
      >
        <span>{{ sub.name }}</span>
        <span
          class="rounded-full px-2 py-0.5 text-xs"
          :class="isSubCategoryActive(currentCategory.slug, sub.slug) ? 'bg-primary/12 text-primary' : 'bg-elevated text-muted'"
        >
          {{ sub.productCount }}
        </span>
      </NuxtLink>
    </div>
  </div>
</template>
