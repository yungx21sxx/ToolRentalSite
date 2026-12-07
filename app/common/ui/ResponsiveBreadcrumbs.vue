<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router'

import { computed, ref } from 'vue'

interface ResponsiveBreadcrumbItem {
  label: string
  to?: RouteLocationRaw
  icon?: string
}

const props = defineProps<{
  items: ResponsiveBreadcrumbItem[]
  color?: 'neutral' | 'primary'
}>()

const device = useDevice()
const isOpen = ref(false)

const showCompact = computed(() => {
  return device.isMobile && props.items.length > 3
})

const parentItem = computed(() => {
  return props.items[props.items.length - 2] ?? null
})

function close() {
  isOpen.value = false
}
</script>

<template>
  <UBreadcrumb
    v-if="!showCompact"
    :items="items"
    :color="color"
  />

  <UPopover
    v-else
    v-model:open="isOpen"
    :content="{ align: 'start', side: 'bottom', sideOffset: 8 }"
  >
    <UButton
      size="xs"
      variant="outline"
      icon="i-lucide-chevron-left"
      class="max-w-full"
    >
      <span class="truncate">
        {{ parentItem?.label ?? 'Назад' }}
      </span>
    </UButton>

    <template #content>
      <nav
        class="w-[min(18rem,calc(100vw-2rem))]"
        aria-label="Навигация по страницам"
      >
        <template
          v-for="(item, index) in items"
          :key="`${item.label}-${index}`"
        >
          <NuxtLink
            v-if="item.to"
            :to="item.to"
            class="flex items-center gap-2 rounded-xl py-2.5 text-sm text-highlighted hover:bg-elevated"
            @click="close"
          >
            <UIcon
              v-if="item.icon"
              :name="item.icon"
              class="size-4 shrink-0 text-muted"
            />
            <span class="min-w-0 break-words">{{ item.label }}</span>
          </NuxtLink>
          <span
            v-else
            class="flex items-center gap-2 rounded-xl py-2.5 text-sm font-medium text-primary"
          >
            <span class="min-w-0 break-words">{{ item.label }}</span>
          </span>
        </template>
      </nav>
    </template>
  </UPopover>
</template>
