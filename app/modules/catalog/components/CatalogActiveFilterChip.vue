<script lang="ts" setup>
defineProps<{
  icon: string
  label: string
}>()

const emit = defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm text-primary transition hover:bg-primary/10"
    @click="emit('click')"
  >
    <UIcon
      :name="icon"
      class="size-4"
    />
    <span class="max-w-[220px] truncate">{{ label }}</span>
    <UIcon
      name="i-lucide-x"
      class="size-4"
    />
  </button>
</template>
