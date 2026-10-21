<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, watch } from 'vue'

import { formatPrice } from '~/common/utils/prices'
import { fetchAdminProductsTable } from '../api/products.api'
import {
  ADMIN_PRODUCTS_TABLE_KEY,
  adminProductsTableColumns,
  pageSizeOptions
} from '../constants/product-table'
import { useAdminProductsTableStore } from '../stores/products-table'

const productsTableStore = useAdminProductsTableStore()

const {
  page,
  rawSearchQuery,
  requestBody,
  hasActiveFilters,
  categoryOptions,
  subcategoryOptions,
  rentalPointOptions,
  categoryModel,
  subcategoryModel,
  rentalPointModel,
  sortingModel,
  pageSizeModel
} = storeToRefs(productsTableStore)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_PRODUCTS_TABLE_KEY,
  () => fetchAdminProductsTable(requestBody.value),
  {
    watch: [requestBody]
  }
)

const columns = computed(() => [...adminProductsTableColumns])
const rows = computed(() => data.value?.items ?? [])
const meta = computed(() => {
  return data.value?.meta ?? {
    page: page.value,
    pageSize: pageSizeModel.value,
    total: 0,
    pageCount: 1
  }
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

onBeforeUnmount(() => {
  productsTableStore.dispose()
})

function formatDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(value))
}

function onSearchInput(value: string | number) {
  productsTableStore.applySearchQuery(String(value ?? ''))
}
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Инвентарь
        </h2>
        <p class="text-sm text-muted">
          Таблица показывает все товары каталога с серверной пагинацией, поиском по названию и артикулу, а также фильтрами по категории, подкатегории и пункту проката.
        </p>
      </div>

      <UButton
        to="/admin/product/create"
        icon="i-lucide-plus"
        class="justify-center rounded-2xl"
      >
        Создать товар
      </UButton>
    </div>

    <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <UFormField
          label="Поиск"
          class="min-w-0 2xl:col-auto"
        >
          <UInput
            :model-value="rawSearchQuery"
            placeholder="Название или артикул"
            icon="i-lucide-search"
            class="w-full"
            @update:model-value="onSearchInput"
          />
        </UFormField>

        <UFormField
          label="Категория"
          class="min-w-0"
        >
          <USelect
            v-model="categoryModel"
            :items="categoryOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="Подкатегория"
          class="min-w-0"
        >
          <USelect
            v-model="subcategoryModel"
            :items="subcategoryOptions"
            value-key="value"
            label-key="label"
            class="w-full"
            :disabled="subcategoryOptions.length <= 1"
          />
        </UFormField>

        <UFormField
          label="Пункт проката"
          class="min-w-0"
        >
          <USelect
            v-model="rentalPointModel"
            :items="rentalPointOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField
          label="На странице"
          class="min-w-0"
        >
          <USelect
            v-model="pageSizeModel"
            :items="pageSizeOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>
      </div>

      <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-muted">
          Найдено: <span class="font-medium text-highlighted">{{ meta.total }}</span>
        </p>

        <div class="flex flex-wrap gap-2">
          <UButton
            color="neutral"
            variant="outline"
            :disabled="pending"
            @click="refresh()"
          >
            Обновить
          </UButton>

          <UButton
            color="neutral"
            variant="ghost"
            :disabled="!hasActiveFilters"
            @click="productsTableStore.resetFilters"
          >
            Сбросить
          </UButton>
        </div>
      </div>
    </div>

    <div
      v-if="error"
      class="rounded-3xl border border-error/30 bg-error/5 p-5"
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

    <div
      v-else
      class="rounded-3xl border border-default bg-default shadow-sm"
    >
      <UTable
        v-model:sorting="sortingModel"
        :data="rows"
        :columns="columns"
        :loading="pending"
        :sorting-options="{ manualSorting: true }"
        empty="Товары не найдены"
        class="w-full"
      >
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
                :to="`/product/${row.original.id}`"
                class="mt-1 inline-flex text-sm text-primary hover:underline"
              >
                Открыть на сайте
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
              :to="`/admin/product/${row.original.id}`"
              color="primary"
              variant="ghost"
              size="sm"
            >
              Редактировать
            </UButton>
          </div>
        </template>
      </UTable>

      <div class="flex flex-col gap-3 border-t border-default px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
  </section>
</template>
