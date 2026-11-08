<script lang="ts" setup>
import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, watch } from 'vue'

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
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

function onSearchInput(value: string | number) {
  usersTableStore.applySearchQuery(String(value ?? ''))
}

function onSearchTypeChange(value: string | number) {
  usersTableStore.setSearchType(value === 'phone' ? 'phone' : 'full-name')
}
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          Пользователи
        </h2>
        <p class="text-sm text-muted">
          Таблица работает с серверной пагинацией, поиском, сортировкой и фильтрами по роли, источнику создания и статусу клиента.
        </p>
      </div>

      <UButton
        to="/admin/users/create"
        icon="i-lucide-plus"
        class="justify-center rounded-2xl"
      >
        Создать пользователя
      </UButton>
    </div>

    <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
      <div class="grid gap-4 xl:grid-cols-3">
        <UFormField label="Тип поиска">
          <USelect
            :model-value="searchType"
            :items="searchTypeOptions"
            value-key="value"
            label-key="label"
            class="w-full"
            @update:model-value="onSearchTypeChange"
          />
        </UFormField>

        <UFormField label="Поиск">
          <UInput
            :model-value="rawSearchQuery"
            :placeholder="searchType === 'phone' ? 'Введите телефон' : 'Введите ФИО'"
            icon="i-lucide-search"
            class="w-full"
            @update:model-value="onSearchInput"
          />
        </UFormField>

        <UFormField label="Роль">
          <USelect
            v-model="roleModel"
            :items="roleOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Источник">
          <USelect
            v-model="sourceModel"
            :items="sourceOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Статус клиента">
          <USelect
            v-model="clientStatusModel"
            :items="clientStatusOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>

        <UFormField label="На странице">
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
            @click="usersTableStore.resetFilters"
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
            Не удалось загрузить пользователей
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
        empty="Пользователи не найдены"
        class="w-full"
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
          <span
            class="text-sm font-medium"
            :class="row.original.debtAmount > 0 ? 'text-error' : 'text-highlighted'"
          >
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
          <span
            v-else
            class="text-sm text-muted"
          >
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
            <UButton
              :to="`/admin/users/edit/${row.original.id}`"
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
          @update:page="usersTableStore.setPage"
        />
      </div>
    </div>
  </section>
</template>
