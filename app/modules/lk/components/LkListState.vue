<script lang="ts" setup>
defineProps<{
  pending: boolean
  hasItems: boolean
  hasError: boolean
  errorTitle: string
  emptyTitle: string
  emptyText: string
  emptyTo: string
  emptyAction: string
  detailedSkeleton?: boolean
}>()

const emit = defineEmits<{
  refresh: []
}>()
</script>

<template>
  <div
    v-if="pending && !hasItems"
    class="space-y-4"
  >
    <div
      v-for="index in 3"
      :key="index"
      class="rounded-2xl border border-default bg-default p-5 shadow-sm"
    >
      <div
        v-if="detailedSkeleton"
        class="animate-pulse space-y-4"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="space-y-2">
            <div class="h-6 w-44 rounded-lg bg-elevated/60" />
            <div class="h-4 w-52 rounded-lg bg-elevated/50" />
          </div>
          <div class="h-8 w-40 rounded-full bg-elevated/60" />
        </div>
        <div class="grid gap-3 md:grid-cols-3">
          <div class="h-20 rounded-2xl bg-elevated/50" />
          <div class="h-20 rounded-2xl bg-elevated/50" />
          <div class="h-20 rounded-2xl bg-elevated/50" />
        </div>
        <div class="h-28 rounded-2xl bg-elevated/50" />
      </div>
      <div
        v-else
        class="h-28 animate-pulse rounded-2xl bg-elevated/50"
      />
    </div>
  </div>

  <div
    v-else-if="hasError"
    class="rounded-2xl border border-error/30 bg-error/5 p-5"
  >
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="space-y-1">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ errorTitle }}
        </h2>
        <p class="text-sm text-muted">
          Попробуйте обновить список немного позже.
        </p>
      </div>

      <UButton
        color="neutral"
        variant="outline"
        class="rounded-2xl"
        @click="emit('refresh')"
      >
        Обновить
      </UButton>
    </div>
  </div>

  <div
    v-else-if="!hasItems"
    class="rounded-2xl border border-dashed border-default bg-default p-8 text-center"
  >
    <h2 class="text-xl font-semibold text-highlighted">
      {{ emptyTitle }}
    </h2>
    <p class="mt-2 text-sm text-muted">
      {{ emptyText }}
    </p>
    <div class="mt-5 flex justify-center">
      <UButton
        :to="emptyTo"
        size="lg"
        class="rounded-2xl"
      >
        {{ emptyAction }}
      </UButton>
    </div>
  </div>

  <div
    v-else
    class="space-y-4"
  >
    <slot />
  </div>
</template>
