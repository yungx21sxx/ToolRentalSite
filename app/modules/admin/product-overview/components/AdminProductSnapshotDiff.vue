<script lang="ts" setup>
import type { ProductSnapshotChange } from '#shared/types/admin/response/product-snapshots.response'

const props = defineProps<{
  changes: ProductSnapshotChange[]
  rentalPointLabelById: Map<string, string>
}>()

function displayLabel(change: ProductSnapshotChange) {
  if (!change.rentalPointId) {
    return change.label
  }

  const name = props.rentalPointLabelById.get(change.rentalPointId) || change.rentalPointId

  if (change.label === change.rentalPointId) {
    return name
  }

  return change.label.replace(change.rentalPointId, name)
}

function displayValue(value: string | null) {
  return value || '—'
}

function hasPair(change: ProductSnapshotChange) {
  return Boolean(change.before || change.after || change.imageBefore || change.imageAfter)
}
</script>

<template>
  <div
    v-if="!changes.length"
    class="text-sm text-muted"
  >
    Поля не менялись
  </div>

  <div
    v-else
    class="space-y-3"
  >
    <div
      v-for="(change, index) in changes"
      :key="`${change.label}-${index}`"
      class="space-y-1"
    >
      <p class="text-xs font-medium uppercase tracking-wide text-muted">
        {{ displayLabel(change) }}
      </p>

      <template v-if="hasPair(change)">
        <div class="rounded-xl bg-error/10 px-3 py-2 text-sm text-highlighted/80">
          <img
            v-if="change.imageBefore"
            :src="change.imageBefore"
            alt=""
            class="mb-1 size-14 rounded-lg object-cover"
          >
          <p v-if="change.before || !change.imageBefore">
            {{ displayValue(change.before) }}
          </p>
        </div>
        <div class="rounded-xl bg-success/10 px-3 py-2 text-sm text-highlighted">
          <img
            v-if="change.imageAfter"
            :src="change.imageAfter"
            alt=""
            class="mb-1 size-14 rounded-lg object-cover"
          >
          <p v-if="change.after || !change.imageAfter">
            {{ displayValue(change.after) }}
          </p>
        </div>
      </template>
    </div>
  </div>
</template>
