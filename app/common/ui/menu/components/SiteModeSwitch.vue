<script lang="ts" setup>
import type { SiteMode } from '~/common/stores/site'
import { storeToRefs } from 'pinia'
import { useSiteStore } from '~/common/stores/site'

defineProps<{
  block?: boolean
}>()

const emit = defineEmits<{
  select: []
}>()

const siteStore = useSiteStore()
const { mode } = storeToRefs(siteStore)

const options: { value: SiteMode, label: string }[] = [
  { value: 'rent', label: 'Аренда' },
  { value: 'sale', label: 'Магазин' }
]

async function select(next: SiteMode) {
  if (mode.value === next) {
    return
  }

  emit('select')
  await siteStore.setMode(next)
}
</script>

<template>
  <div
    class="rounded-full bg-slate-100 p-0.5" :class="block ? 'flex w-full' : 'inline-flex'" role="group"
    aria-label="Режим сайта"
  >
    <button
      v-for="option in options" :key="option.value" type="button"
      class="h-8 rounded-full px-3 text-sm font-medium transition" :class="[
        block ? 'flex-1' : '',
        mode === option.value
          ? 'bg-primary text-white shadow-sm'
          : 'text-slate-500 hover:text-slate-950'
      ]" :aria-pressed="mode === option.value" @click="select(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
