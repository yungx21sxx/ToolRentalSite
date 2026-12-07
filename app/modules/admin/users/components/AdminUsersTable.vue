<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, watch } from 'vue'

import { formatDateTime } from '~/common/utils/dates'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminUsersTable } from '../api/users.api'
import {
  ADMIN_USERS_TABLE_KEY,
  adminUsersTableColumns,
  bookingStatusMap,
  clientStatusLabelMap,
  clientStatusOptions,
  pageSizeOptions,
  roleLabelMap,
  roleOptions,
  searchTypeOptions,
  sourceLabelMap,
  sourceOptions
} from '../constants/user-table'
import { useAdminUsersTableStore } from '../stores/users-table'

const usersTableStore = useAdminUsersTableStore()

const {
  page,
  isFiltersOpen,
  searchType,
  rawSearchQuery,
  roleModel,
  sourceModel,
  clientStatusModel,
  pageSizeModel,
  sortingModel,
  requestBody,
  hasActiveFilters
} = storeToRefs(usersTableStore)

const {
  data,
  pending,
  error,
  refresh
} = await useAsyncData(
  ADMIN_USERS_TABLE_KEY,
  () => fetchAdminUsersTable(requestBody.value),
  {
    watch: [requestBody]
  }
)

const columns = computed(() => [...adminUsersTableColumns])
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
  () => meta.value.pageCount,
  pageCount => usersTableStore.syncPageWithinBounds(pageCount)
)

onBeforeUnmount(() => {
  usersTableStore.dispose()
})

function formatCreatedAt(value: string) {
  return formatDateTime(value)
}

function onSearchInput(value: string | number) {
  usersTableStore.applySearchQuery(String(value ?? ''))
}

function onSearchTypeChange(value: string | number) {
  usersTableStore.setSearchType(value === 'phone' ? 'phone' : 'full-name')
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Пользователи
        </h2>
        <p class="mt-1 text-sm text-muted">
          Найдено: <span class="font-medium text-highlighted">{{ meta.total }}</span>
        </p>
      </div>

      <UButton
        to="/admin/users/create" icon="i-lucide-plus" class="shrink-0 rounded-xl"
        aria-label="Создать пользователя"
      >
        <span class="hidden sm:inline">Создать пользователя</span>
      </UButton>
    </div>

    <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div class="flex min-w-0 flex-1 max-md:flex-col max-md:items-start items-center gap-2">
        <USelect
          :model-value="searchType" :items="searchTypeOptions" value-key="value" label-key="label" size="md"
          class="w-36 shrink-0 max-md:w-full" aria-label="Тип поиска" @update:model-value="onSearchTypeChange"
        />
        <UInput
          :model-value="rawSearchQuery" :placeholder="searchType === 'phone' ? 'Введите телефон' : 'Введите ФИО'"
          icon="i-lucide-search" size="md" class="min-w-0 flex-1" @update:model-value="onSearchInput"
        />
        <UButton
          color="neutral" variant="ghost" icon="i-lucide-refresh-cw" size="md" class="shrink-0 rounded-xl"
          aria-label="Обновить" :loading="pending" @click="refresh()"
        />
      </div>

      <UButton
        icon="i-lucide-sliders-horizontal" size="md"
        class="w-full justify-center rounded-xl sm:w-auto sm:shrink-0" @click="isFiltersOpen = true"
      >
        Фильтры
      </UButton>
    </div>

    <div v-if="error" class="rounded-2xl border border-error/30 bg-error/5 p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1">
          <h3 class="text-lg font-semibold text-highlighted">
            Не удалось загрузить пользователей
          </h3>
          <p class="text-sm text-muted">
            Попробуйте обновить список ещё раз.
          </p>
        </div>

        <UButton color="neutral" variant="outline" @click="refresh()">
          Повторить
        </UButton>
      </div>
    </div>

    <div v-else>
      <UTable
        v-model:sorting="sortingModel" :data="rows" :columns="columns" :loading="pending"
        :sorting-options="{ manualSorting: true }" empty="Пользователи не найдены" class="w-full"
      >
        <template #createdAt-cell="{ row }">
          <div class="min-w-[140px] text-sm text-highlighted">
            {{ formatCreatedAt(row.original.createdAt) }}
          </div>
        </template>

        <template #fullName-cell="{ row }">
          <div class="min-w-[220px]">
            <NuxtLink
              :to="`/admin/users/${row.original.id}`"
              class="font-medium text-highlighted transition-colors hover:text-primary"
            >
              {{ row.original.fullName }}
            </NuxtLink>
            <p class="text-xs text-muted">
              {{ roleLabelMap[row.original.role] }} • {{ clientStatusLabelMap[row.original.clientStatus] }}
            </p>
          </div>
        </template>

        <template #debtAmount-cell="{ row }">
          <span class="text-sm font-medium" :class="row.original.debtAmount > 0 ? 'text-error' : 'text-highlighted'">
            {{ formatPrice(row.original.debtAmount) }} ₽
          </span>
        </template>

        <template #bookingsCount-cell="{ row }">
          <span class="text-sm font-medium text-highlighted">
            {{ row.original.bookingsCount }}
          </span>
        </template>

        <template #revenue-cell="{ row }">
          <span class="text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.revenue) }} ₽
          </span>
        </template>

        <template #purchasesAmount-cell="{ row }">
          <span class="text-sm font-medium text-highlighted">
            {{ formatPrice(row.original.purchasesAmount) }} ₽
          </span>
        </template>

        <template #phone-cell="{ row }">
          <span class="text-sm text-highlighted">
            {{ row.original.phone }}
          </span>
        </template>

        <template #currentBookingStatus-cell="{ row }">
          <span
            v-if="row.original.currentBookingStatus"
            class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
            :class="bookingStatusMap[row.original.currentBookingStatus].className"
          >
            {{ bookingStatusMap[row.original.currentBookingStatus].label }}
          </span>
          <span v-else class="text-sm text-muted">
            Нет активной аренды
          </span>
        </template>

        <template #source-cell="{ row }">
          <span class="text-sm text-highlighted">
            {{ sourceLabelMap[row.original.source] }}
          </span>
        </template>

        <template #actions-cell="{ row }">
          <div class="flex justify-end">
            <UButton :to="`/admin/users/edit/${row.original.id}`" color="primary" variant="ghost" size="sm">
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
          :page="page" :items-per-page="meta.pageSize" :total="meta.total"
          @update:page="usersTableStore.setPage"
        />
      </div>
    </div>

    <USlideover v-model:open="isFiltersOpen" side="right" title="Фильтры" :ui="{ content: 'max-w-md' }">
      <template #body>
        <div class="space-y-6">
          <UFormField label="Роль">
            <USelect v-model="roleModel" :items="roleOptions" value-key="value" label-key="label" class="w-full" />
          </UFormField>

          <UFormField label="Источник">
            <USelect v-model="sourceModel" :items="sourceOptions" value-key="value" label-key="label" class="w-full" />
          </UFormField>

          <UFormField label="Статус клиента">
            <USelect
              v-model="clientStatusModel" :items="clientStatusOptions" value-key="value" label-key="label"
              class="w-full"
            />
          </UFormField>

          <UFormField label="На странице">
            <USelect
              v-model="pageSizeModel" :items="pageSizeOptions" value-key="value" label-key="label"
              class="w-full"
            />
          </UFormField>

          <div class="flex gap-2">
            <UButton class="flex-1 justify-center" @click="isFiltersOpen = false">
              Применить
            </UButton>
            <UButton
              color="neutral" variant="outline" class="flex-1 justify-center" :disabled="!hasActiveFilters"
              @click="usersTableStore.resetFilters"
            >
              Сбросить
            </UButton>
          </div>
        </div>
      </template>
    </USlideover>
  </section>
</template>
