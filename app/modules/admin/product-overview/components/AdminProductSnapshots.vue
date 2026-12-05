<script lang="ts" setup>
import type { ProductSnapshotsResponse } from '#shared/types/admin/response/product-snapshots.response'

import { computed, ref, watch } from 'vue'

import { apiFetch } from '~/common/api/client'
import { formatDateTime } from '~/common/utils/dates'
import AdminProductSnapshotDiff from './AdminProductSnapshotDiff.vue'

const props = defineProps<{
  productId: string
  rentalPointLabelById: Map<string, string>
}>()

const page = ref(1)
const pageSize = 10
const expandedId = ref<string | null>(null)

watch(
  () => props.productId,
  () => {
    page.value = 1
    expandedId.value = null
  }
)

const {
  data,
  pending,
  error
} = await useAsyncData(
  () => `admin-product-snapshots:${props.productId}:${page.value}`,
  () => apiFetch<ProductSnapshotsResponse>(
    `/api/admin/product/${props.productId}/snapshots`,
    {
      query: {
        page: page.value,
        pageSize
      }
    }
  ),
  {
    watch: [page, () => props.productId]
  }
)

const items = computed(() => data.value?.items ?? [])
const meta = computed(() => {
  return data.value?.meta ?? {
    page: page.value,
    pageSize,
    total: 0,
    pageCount: 1
  }
})

function actionLabel(action: string) {
  return action === 'Create' ? 'Создание' : 'Изменение'
}

function toggleExpanded(id: string) {
  expandedId.value = expandedId.value === id ? null : id
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  expandedId.value = null
}
</script>

<template>
  <section class="rounded-2xl border border-default bg-default shadow-sm">
    <div class="border-b border-default px-5 py-4 sm:px-6">
      <h3 class="text-sm font-semibold text-highlighted">
        История изменений
      </h3>
    </div>

    <div
      v-if="error"
      class="px-5 py-4 text-sm text-error sm:px-6"
    >
      {{ error.message || 'Не удалось загрузить историю.' }}
    </div>

    <div
      v-else-if="pending && !items.length"
      class="space-y-3 px-5 py-4 sm:px-6"
    >
      <USkeleton class="h-12 w-full rounded-2xl" />
      <USkeleton class="h-12 w-full rounded-2xl" />
    </div>

    <div
      v-else-if="!items.length"
      class="px-5 py-8 text-center text-sm text-muted sm:px-6"
    >
      Пока нет снапшотов
    </div>

    <ul
      v-else
      class="divide-y divide-default"
    >
      <li
        v-for="item in items"
        :key="item.id"
      >
        <button
          type="button"
          class="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-elevated/50 sm:px-6"
          @click="toggleExpanded(item.id)"
        >
          <div class="min-w-0 space-y-0.5">
            <p class="text-sm font-medium text-highlighted">
              {{ actionLabel(item.action) }}
              <span class="font-normal text-muted">·</span>
              {{ item.actorName || 'Система' }}
            </p>
            <p class="text-xs text-muted">
              {{ formatDateTime(item.createdAt) }}
              <span v-if="item.summary">· {{ item.summary }}</span>
            </p>
          </div>
          <UIcon
            name="i-lucide-chevron-down"
            class="mt-1 size-4 shrink-0 text-muted transition"
            :class="expandedId === item.id ? 'rotate-180' : ''"
          />
        </button>

        <div
          v-if="expandedId === item.id"
          class="border-t border-default bg-elevated/40 px-5 py-4 sm:px-6"
        >
          <AdminProductSnapshotDiff
            :changes="item.changes"
            :rental-point-label-by-id="rentalPointLabelById"
          />
        </div>
      </li>
    </ul>

    <div
      v-if="meta.total > pageSize"
      class="flex flex-col gap-3 border-t border-default px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <p class="text-sm text-muted">
        Страница {{ meta.page }} из {{ meta.pageCount }}
      </p>
      <UPagination
        :page="page"
        :items-per-page="meta.pageSize"
        :total="meta.total"
        @update:page="onPageChange"
      />
    </div>
  </section>
</template>
