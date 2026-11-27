<script lang="ts" setup>
import type { ProductSnapshotItem, ProductSnapshotsResponse } from '#shared/types/admin/response/product-snapshots.response'

import { computed, ref, watch } from 'vue'

import { apiFetch } from '~/common/api/client'
import ConfirmOperationModal from '~/common/ui/modals/ConfirmOperationModal.vue'
import { formatDateTime } from '~/common/utils/dates'
import AdminProductSnapshotDiff from '~/modules/admin/product-overview/components/AdminProductSnapshotDiff.vue'
import { useAdminProductFormStore } from '../stores/product-form'

const props = defineProps<{
  productId: string
}>()

const productFormStore = useAdminProductFormStore()
const isOpen = ref(false)
const page = ref(1)
const pageSize = 10
const expandedId = ref<string | null>(null)
const isConfirmOpen = ref(false)
const pendingSnapshot = ref<ProductSnapshotItem | null>(null)

const rentalPointLabelById = computed(() => {
  return new Map(productFormStore.state.rentalPoints.map(point => [point.rentalPointId, point.rentalPointLabel]))
})

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  () => `admin-product-snapshot-history:${props.productId}:${page.value}`,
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
    watch: [page, () => props.productId],
    immediate: false
  }
)

watch(isOpen, (open) => {
  if (open) {
    refresh()
  }
})

const items = computed(() => data.value?.items ?? [])
const meta = computed(() => {
  return data.value?.meta ?? {
    page: page.value,
    pageSize,
    total: 0,
    pageCount: 1
  }
})

const confirmOperation = computed(() => {
  const snapshot = pendingSnapshot.value
  const missingPhotos = snapshot?.photos.filter(photo => !photo.alive).length ?? 0
  const subtitle = missingPhotos
    ? `В форму попадут поля и пункты. ${missingPhotos} фото уже удалены и не восстановятся.`
    : 'Текущие значения формы будут заменены. В базу они запишутся только после сохранения.'

  return {
    title: 'Подставить снапшот?',
    subtitle,
    confirmText: 'Подставить',
    cancelText: 'Отмена',
    onConfirm: () => {
      if (!pendingSnapshot.value) {
        return
      }

      productFormStore.applySnapshot(pendingSnapshot.value)
      isOpen.value = false
    }
  }
})

function actionLabel(action: string) {
  return action === 'Create' ? 'Создание' : 'Изменение'
}

function toggleExpanded(id: string) {
  expandedId.value = expandedId.value === id ? null : id
}

function askApply(snapshot: ProductSnapshotItem) {
  pendingSnapshot.value = snapshot
  isConfirmOpen.value = true
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  expandedId.value = null
}
</script>

<template>
  <UButton
    type="button"
    color="neutral"
    variant="outline"
    icon="i-lucide-history"
    @click="isOpen = true"
  >
    История
  </UButton>

  <USlideover
    v-model:open="isOpen"
    side="right"
    title="История"
    :ui="{ content: 'max-w-lg' }"
  >
    <template #body>
      <div
        v-if="error"
        class="text-sm text-error"
      >
        {{ error.message || 'Не удалось загрузить историю.' }}
      </div>

      <div
        v-else-if="pending && !items.length"
        class="space-y-3"
      >
        <USkeleton class="h-14 w-full rounded-2xl" />
        <USkeleton class="h-14 w-full rounded-2xl" />
        <USkeleton class="h-14 w-full rounded-2xl" />
      </div>

      <p
        v-else-if="!items.length"
        class="text-sm text-muted"
      >
        Пока нет снапшотов
      </p>

      <div
        v-else
        class="space-y-4"
      >
        <ul class="divide-y divide-default rounded-2xl border border-default">
          <li
            v-for="item in items"
            :key="item.id"
          >
            <button
              type="button"
              class="flex w-full items-start justify-between gap-3 px-3 py-3 text-left"
              @click="toggleExpanded(item.id)"
            >
              <span class="min-w-0">
                <span class="block text-sm font-medium text-highlighted">
                  {{ actionLabel(item.action) }} · {{ item.actorName || 'Система' }}
                </span>
                <span class="mt-0.5 block text-xs text-muted">
                  {{ formatDateTime(item.createdAt) }} · {{ item.summary }}
                </span>
              </span>
              <UIcon
                name="i-lucide-chevron-down"
                class="mt-1 size-4 shrink-0 text-muted transition"
                :class="expandedId === item.id ? 'rotate-180' : ''"
              />
            </button>

            <div
              v-if="expandedId === item.id"
              class="space-y-3 border-t border-default bg-elevated/40 px-3 py-3"
            >
              <AdminProductSnapshotDiff
                :changes="item.changes"
                :rental-point-label-by-id="rentalPointLabelById"
              />
              <UButton
                type="button"
                size="sm"
                class="w-full justify-center"
                @click="askApply(item)"
              >
                Подставить в форму
              </UButton>
            </div>
          </li>
        </ul>

        <div
          v-if="meta.total > pageSize"
          class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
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
      </div>
    </template>
  </USlideover>

  <ConfirmOperationModal
    v-model:open="isConfirmOpen"
    :operation="confirmOperation"
  />
</template>
