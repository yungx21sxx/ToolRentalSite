<script lang="ts" setup>
import type { CatalogSubcategoryChip } from '../utils/catalog-view'

import { computed, ref } from 'vue'

const props = defineProps<{
  chips: CatalogSubcategoryChip[]
}>()

const PREVIEW_COUNT = 5

const isExpanded = ref(false)

const orderedChips = computed(() => {
  const selected = props.chips.filter(chip => chip.active)
  const rest = props.chips.filter(chip => !chip.active)

  return [...selected, ...rest]
})

const shownSubcategories = computed(() => {
  if (isExpanded.value) {
    return orderedChips.value
  }

  return orderedChips.value.slice(0, PREVIEW_COUNT)
})

const hasHiddenSubcategories = computed(() => props.chips.length > PREVIEW_COUNT)
</script>

<template>
  <div
    v-if="chips.length > 0"
    class="pb-2"
  >
    <div class="flex flex-wrap gap-1.5 sm:hidden">
      <NuxtLink
        v-for="sub in shownSubcategories"
        :key="`mobile-${sub.slug}`"
        :to="sub.to"
        class="inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[14px] transition-colors"
        :class="sub.active
          ? 'border-primary bg-primary/8 text-primary'
          : 'border-default bg-slate-50 text-highlighted'"
        :aria-current="sub.active ? 'page' : undefined"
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
        v-for="sub in orderedChips"
        :key="`desktop-${sub.slug}`"
        :to="sub.to"
        class="inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors"
        :class="sub.active
          ? 'border-primary bg-primary/8 text-primary'
          : 'border-default bg-slate-50 text-highlighted hover:border-primary/30 hover:text-primary'"
        :aria-current="sub.active ? 'page' : undefined"
      >
        <span>{{ sub.name }}</span>
        <span class="rounded-full px-2 py-0.5 text-xs bg-primary/10 text-primary">
          {{ sub.productCount }}
        </span>
      </NuxtLink>
    </div>
  </div>
</template>
