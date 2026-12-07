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
    :ui="{
      link: 'aria-[current=page]:font-medium aria-[current=page]:text-primary'
    }"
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
            v-if="item.to && index !== items.length - 1"
            :to="item.to"
            class="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-elevated hover:text-highlighted"
            @click="close"
          >
            <UIcon
              v-if="item.icon"
              :name="item.icon"
              class="size-4 shrink-0"
            />
            <span class="min-w-0 break-words">{{ item.label }}</span>
          </NuxtLink>
          <span
            v-else
            class="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-primary"
            aria-current="page"
          >
            <span class="min-w-0 break-words">{{ item.label }}</span>
          </span>
        </template>
      </nav>
    </template>
  </UPopover>
</template>
