<script lang="ts" setup>
defineProps<{
  name: string
  sku: string
  showAvailability: boolean
  isAvailable: boolean
  categoryName: string
  subCategoryName: string
  extraLabel?: string
}>()
</script>

<template>
  <div>
    <div class="flex flex-col gap-2 border-b border-default pb-4">
      <h1 class="text-2xl font-semibold text-highlighted sm:text-3xl">
        {{ name }}
      </h1>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span
          v-if="showAvailability"
          class="inline-flex items-center gap-2"
          :class="isAvailable ? 'text-[#76b82a]' : 'text-error'"
        >
          <span class="size-2 rounded-full bg-current" />
          <span class="font-medium">
            {{ isAvailable ? 'В наличии' : 'Нет в наличии' }}
          </span>
        </span>

        <span class="text-muted">
          Артикул: {{ sku }}
        </span>
      </div>
    </div>

    <div class="mt-5 flex flex-wrap gap-2">
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ categoryName }}
      </span>
      <span class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted">
        {{ subCategoryName }}
      </span>
      <span
        v-if="extraLabel"
        class="inline-flex rounded-full border border-default bg-default px-3 py-1 text-xs font-medium text-muted"
      >
        {{ extraLabel }}
      </span>
    </div>
  </div>
</template>
