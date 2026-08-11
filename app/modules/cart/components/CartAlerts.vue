<script lang="ts" setup>
defineProps<{
  errorMessage: string | null
  missingProductIds: string[]
}>()

const emit = defineEmits<{
  clearMissing: []
}>()
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="errorMessage"
      class="rounded-3xl border border-error/30 bg-error/5 p-4 text-sm text-error"
    >
      {{ errorMessage }}
    </div>

    <div
      v-if="missingProductIds.length"
      class="rounded-3xl border border-warning/30 bg-warning/5 p-4"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-highlighted">
          Некоторые товары больше недоступны и не могут быть показаны в корзине.
        </p>

        <UButton
          color="neutral"
          variant="outline"
          class="rounded-2xl"
          @click="emit('clearMissing')"
        >
          Удалить отсутствующие
        </UButton>
      </div>
    </div>
  </div>
</template>
