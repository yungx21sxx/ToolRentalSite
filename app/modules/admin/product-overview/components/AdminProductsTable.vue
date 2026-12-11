<script lang="ts" setup>
import type { TableColumn } from '@nuxt/ui'
import type { AdminProductTableRowResponse } from '#shared/types/admin/response/product-table.response'

import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { useAdminCartStore } from '~/common/admin/cart.store'
import { formatNumericDate } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminProductsTable } from '../api/products.api'
import {
  ADMIN_PRODUCTS_TABLE_KEY,
  adminProductColumnOptions,
  adminProductsTableColumns,
  pageSizeOptions
} from '../constants/product-table'
import { useAdminProductsTableStore, useAdminSaleProductsTableStore } from '../stores/products-table'

const props = withDefaults(defineProps<{
  saleOnly?: boolean
}>(), {
  saleOnly: false
})

const inventoryStore = useAdminProductsTableStore()
const saleStore = useAdminSaleProductsTableStore()
const productsTableStore = props.saleOnly ? saleStore : inventoryStore
const adminCart = useAdminCartStore()
const pageTitle = computed(() => props.saleOnly ? 'Товары' : 'Инвентарь')
const selectedIds = ref<string[]>([])

const {
  page,
  rawSearchQuery,
  requestBody,
  hasActiveFilters,
  categoryOptions,
  subcategoryOptions,
  rentalPointOptions,
  rentPointUUIDs,
  forSale,
  isFiltersOpen,
  visibleColumnIds,
  categoryModel,
  subcategoryModel,
  sortingModel,
  pageSizeModel
} = storeToRefs(productsTableStore)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  props.saleOnly ? 'admin-sale-products-table' : ADMIN_PRODUCTS_TABLE_KEY,
  () => fetchAdminProductsTable(requestBody.value),
  {
    watch: [requestBody]
  }
)

const selectColumn: TableColumn<AdminProductTableRowResponse> = {
  id: 'select'
}

const columns = computed(() => {
  const visible = adminProductsTableColumns.filter((column) => {
    const key = 'accessorKey' in column ? String(column.accessorKey) : ''
    return key === 'actions' || visibleColumnIds.value.includes(key)
  })

  return [selectColumn, ...visible]
})
const rows = computed(() => data.value?.items ?? [])
const meta = computed(() => {
  return data.value?.meta ?? {
    page: page.value,
    pageSize: pageSizeModel.value,
    total: 0,
    pageCount: 1
  }
})
const selectedCount = computed(() => selectedIds.value.length)
const pageSelectionState = computed(() => {
  if (!rows.value.length) {
    return false
  }

  const selectedOnPage = rows.value.filter(row => selectedIds.value.includes(row.id)).length

  if (selectedOnPage === 0) {
    return false
  }

  if (selectedOnPage === rows.value.length) {
    return true
  }

  return 'indeterminate' as const
})

watch(
  () => data.value?.filters,
  (filters) => {
    if (filters) {
      productsTableStore.updateFilterOptions(filters)
    }
  },
  {
    immediate: true
  }
)

watch(
  () => meta.value.pageCount,
  pageCount => productsTableStore.syncPageWithinBounds(pageCount)
)

watch(page, () => {
  selectedIds.value = []
})

onBeforeUnmount(() => {
  productsTableStore.dispose()
})

function formatDate(value: string) {
  return formatNumericDate(value)
}

function onSearchInput(value: string | number) {
  productsTableStore.applySearchQuery(String(value ?? ''))
}

function isSelected(id: string) {
  return selectedIds.value.includes(id)
}

function toggleRow(id: string, checked: boolean | 'indeterminate') {
  if (checked === true) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value = [...selectedIds.value, id]
    }
    return
  }

  selectedIds.value = selectedIds.value.filter(selectedId => selectedId !== id)
}

function toggleAllPage(checked: boolean | 'indeterminate') {
  if (checked === true) {
    const next = new Set(selectedIds.value)

    for (const row of rows.value) {
      next.add(row.id)
    }

    selectedIds.value = [...next]
    return
  }

  const pageIds = new Set(rows.value.map(row => row.id))
  selectedIds.value = selectedIds.value.filter(id => !pageIds.has(id))
}

function addSelectedToCart() {
  const idSet = new Set(selectedIds.value)

  for (const row of rows.value) {
    if (!idSet.has(row.id)) {
      continue
    }

    adminCart.add({
      productId: row.id,
      name: row.name,
      sku: row.SKU,
      photoUrl: row.photo,
      dailyPrice: row.dailyPrice,
      deposit: 0,
      salePrice: row.salePrice,
      saleStock: row.saleStock,
      availableQuantity: row.availableQuantity,
      salePoints: []
    })
  }

  selectedIds.value = []
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          {{ pageTitle }}
        </h2>
        <p class="mt-1 text-sm text-muted">
          Найдено: <span class="font-medium text-highlighted">{{ meta.total }}</span>
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <UButton
          v-if="selectedCount"
          color="primary"
          variant="soft"
          icon="i-lucide-shopping-cart"
          class="rounded-xl"
          @click="addSelectedToCart"
        >
          В корзину ({{ selectedCount }})
        </UButton>
        <UButton
          to="/admin/product/create"
          icon="i-lucide-plus"
          class="rounded-xl"
          aria-label="Создать товар"
        >
          <span class="hidden sm:inline">Создать товар</span>
        </UButton>
      </div>
    </div>

    <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <UInput
          :model-value="rawSearchQuery"
          placeholder="Название или артикул"
          icon="i-lucide-search"
          size="md"
          class="min-w-0 flex-1"
          @update:model-value="onSearchInput"
        />

        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-refresh-cw"
          size="md"
          class="shrink-0 rounded-xl"
          aria-label="Обновить"
          :loading="pending"
          @click="refresh()"
        />
      </div>

      <UButton
        icon="i-lucide-sliders-horizontal"
        size="md"
        class="w-full justify-center rounded-xl sm:w-auto sm:shrink-0"
        @click="isFiltersOpen = true"
      >
        Фильтры
      </UButton>
    </div>

    <div
      v-if="error"
      class="rounded-2xl border border-error/30 bg-error/5 p-5"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Не удалось загрузить товары
          </h3>
          <p class="text-sm text-muted">
            Попробуйте обновить список ещё раз.
          </p>
        </div>

        <UButton
          color="neutral"
          variant="outline"
          @click="refresh()"
        >
          Повторить
        </UButton>
      </div>
    </div>

    <div v-else class="min-w-0 max-w-full">
      <UTable
        v-model:sorting="sortingModel"
        :data="rows"
        :columns="columns"
        :loading="pending"
        :sorting-options="{ manualSorting: true }"
        empty="Товары не найдены"
        class="w-full"
      >
        <template #select-header>
          <UCheckbox
            :model-value="pageSelectionState"
            aria-label="Выбрать все на странице"
            @update:model-value="toggleAllPage"
          />
        </template>

        <template #select-cell="{ row }">
          <UCheckbox
            :model-value="isSelected(row.original.id)"
            :aria-label="`Выбрать ${row.original.name}`"
            @update:model-value="toggleRow(row.original.id, $event)"
          />
        </template>

        <template #createdAt-cell="{ row }">
          <div class="min-w-[120px] text-sm text-highlighted">
            {{ formatDate(row.original.createdAt) }}
          </div>
        </template>

        <template #name-cell="{ row }">
          <div class="flex min-w-[260px] items-start gap-3">
            <div class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-default bg-elevated">
              <img
                v-if="row.original.photo"
                :src="row.original.photo"
                :alt="row.original.name"
                class="size-full object-cover"
              >
              <UIcon
                v-else
                name="i-lucide-package"
                class="size-6 text-muted"
              />
            </div>

            <div class="min-w-0">
              <NuxtLink
                :to="`/admin/product/${row.original.id}`"
                class="line-clamp-2 font-medium text-highlighted transition-colors hover:text-primary"
              >
                {{ row.original.name }}
              </NuxtLink>
              <p class="mt-1 text-sm text-muted">
                АРТ: {{ row.original.SKU }}
              </p>
              <NuxtLink
                :to="`/admin/product/${row.original.id}`"
                class="mt-1 inline-flex text-sm text-primary hover:underline"
              >
                Открыть
              </NuxtLink>
            </div>
          </div>
        </template>

        <template #categoryName-cell="{ row }">
          <div class="min-w-[180px]">
            <p class="text-sm font-medium text-highlighted">
              {{ row.original.categoryName }}
            </p>
            <p class="text-sm text-muted">
              {{ row.original.subcategoryName }}
            </p>
          </div>
        </template>

        <template #rentalPointLabels-cell="{ row }">
          <div class="min-w-[220px] space-y-1">
            <p
              v-for="label in row.original.rentalPointLabels"
              :key="`${row.original.id}-${label}`"
              class="text-sm text-highlighted"
            >
              {{ label }}
            </p>
            <span
              v-if="!row.original.rentalPointLabels.length"
              class="text-sm text-muted"
            >
              Не указан
            </span>
          </div>
        </template>

        <template #forRent-cell="{ row }">
          <span class="text-sm text-highlighted">
            {{ row.original.forRent ? 'Да' : 'Нет' }}
          </span>
        </template>

        <template #forSale-cell="{ row }">
          <span class="text-sm text-highlighted">
            {{ row.original.forSale ? 'Да' : 'Нет' }}
          </span>
        </template>

        <template #salePrice-cell="{ row }">
          <div class="min-w-[130px] text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.salePrice) }} ₽
          </div>
        </template>

        <template #saleStock-cell="{ row }">
          <div class="min-w-[120px] text-sm text-highlighted">
            {{ row.original.saleStock }}
          </div>
        </template>

        <template #dailyPrice-cell="{ row }">
          <div class="min-w-[120px] text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.dailyPrice) }} ₽/сут
          </div>
        </template>

        <template #purchasePrice-cell="{ row }">
          <div class="min-w-[160px] text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.purchasePrice) }} ₽
          </div>
        </template>

        <template #availableQuantity-cell="{ row }">
          <div class="min-w-[90px] text-sm text-highlighted">
            {{ row.original.availableQuantity }}
          </div>
        </template>

        <template #bookingsCount-cell="{ row }">
          <div class="min-w-[90px] text-sm text-highlighted">
            {{ row.original.bookingsCount }}
          </div>
        </template>

        <template #profit-cell="{ row }">
          <div class="min-w-[120px] text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.profit) }} ₽
          </div>
        </template>

        <template #actions-cell="{ row }">
          <div class="flex justify-end">
            <UButton
              :to="`/admin/product/${row.original.id}/edit`"
              color="primary"
              variant="ghost"
              size="sm"
            >
              Редактировать
            </UButton>
          </div>
        </template>
      </UTable>

      <div class="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-muted">
          Страница {{ meta.page }} из {{ meta.pageCount }}
        </p>

        <UPagination
          :page="page"
          :items-per-page="meta.pageSize"
          :total="meta.total"
          @update:page="productsTableStore.setPage"
        />
      </div>
    </div>

    <USlideover
      v-model:open="isFiltersOpen"
      side="right"
      title="Фильтры"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <div class="space-y-6">
          <div
            v-if="!saleOnly"
            class="space-y-3"
          >
            <p class="text-sm font-medium text-highlighted">
              Доступность
            </p>
            <label class="flex items-center gap-3 text-sm">
              <UCheckbox
                :model-value="forSale"
                @update:model-value="productsTableStore.setForSale(Boolean($event))"
              />
              Аренда и продажа
            </label>
          </div>

          <UFormField label="Категория">
            <USelect
              v-model="categoryModel"
              :items="categoryOptions"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Подкатегория">
            <USelect
              v-model="subcategoryModel"
              :items="subcategoryOptions"
              value-key="value"
              label-key="label"
              class="w-full"
              :disabled="subcategoryOptions.length <= 1"
            />
          </UFormField>

          <div class="space-y-3">
            <p class="text-sm font-medium text-highlighted">
              Пункты проката
            </p>
            <label
              v-for="point in rentalPointOptions"
              :key="point.value"
              class="flex items-center gap-3 text-sm"
            >
              <UCheckbox
                :model-value="rentPointUUIDs.includes(point.value)"
                @update:model-value="productsTableStore.toggleRentalPoint(point.value)"
              />
              {{ point.label }}
            </label>
          </div>

          <div class="space-y-3">
            <p class="text-sm font-medium text-highlighted">
              Колонки таблицы
            </p>
            <label
              v-for="column in adminProductColumnOptions"
              :key="column.id"
              class="flex items-center gap-3 text-sm"
            >
              <UCheckbox
                :model-value="visibleColumnIds.includes(column.id)"
                @update:model-value="productsTableStore.toggleColumn(column.id)"
              />
              {{ column.label }}
            </label>
          </div>

          <UFormField label="На странице">
            <USelect
              v-model="pageSizeModel"
              :items="pageSizeOptions"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </UFormField>

          <div class="flex gap-2">
            <UButton
              class="flex-1 justify-center"
              @click="isFiltersOpen = false"
            >
              Применить
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              class="flex-1 justify-center"
              :disabled="!hasActiveFilters"
              @click="productsTableStore.resetFilters"
            >
              Сбросить
            </UButton>
          </div>
        </div>
      </template>
    </USlideover>
  </section>
</template>
