<script lang="ts" setup>
import type { RouteLocationRaw } from 'vue-router'

defineProps<{
  to: RouteLocationRaw
  active: boolean
  label: string
  count: number
  variant?: 'sidebar' | 'drawer'
}>()

const emit = defineEmits<{
  click: []
}>()
</script>

<template>
  <NuxtLink
    :to="to"
    class="flex items-center justify-between gap-3 rounded-2xl px-3 transition"
    :class="[
      variant === 'drawer' ? 'py-3' : 'py-2.5',
      active
        ? 'bg-primary/8 text-primary'
        : variant === 'drawer'
          ? 'bg-elevated/40 hover:bg-elevated/70'
          : 'hover:bg-elevated/70'
    ]"
    @click.prevent="emit('click')"
  >
    <span class="min-w-0 break-words text-sm font-medium text-highlighted">
      {{ label }}
    </span>

    <UBadge
      color="neutral"
      variant="subtle"
      size="sm"
      class="shrink-0"
    >
      {{ count }}
    </UBadge>
  </NuxtLink>
</template>
