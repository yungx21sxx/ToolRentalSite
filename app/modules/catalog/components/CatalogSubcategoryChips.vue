<script lang="ts" setup>
import { useCatalogCategoryNav } from '../composables/useCatalogCategoryNav'
import { useCatalogSelection } from '../composables/useCatalogSelection'

const { currentCategory, visibleSubcategories } = useCatalogSelection()
const { isSubCategoryActive, selectSubcategory, subcategoryRoute } = useCatalogCategoryNav()
</script>

<template>
  <div
    v-if="currentCategory && visibleSubcategories.length > 0"
    class="pb-2"
  >
    <div class="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      <NuxtLink
        v-for="sub in visibleSubcategories"
        :key="sub.slug"
        :to="subcategoryRoute(currentCategory.slug, sub.slug)"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors"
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
