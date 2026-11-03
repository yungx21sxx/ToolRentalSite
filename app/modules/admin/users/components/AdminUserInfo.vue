<script lang="ts" setup>
import type { AdminUserInfoResponse } from '#shared/types/admin/response/user-info.response'

import { computed, ref, watch } from 'vue'
import { createError } from '#app'
import { BookingStatus } from '#shared/enums/bookings'

import { ApiError } from '~/common/api/client'
import { formatPrice } from '~/common/utils/prices'
import { fetchAdminUserInfo } from '../api/users.api'

const props = defineProps<{
  userId: string
}>()

if (!props.userId) {
  throw createError({
    statusCode: 400,
    statusMessage: 'Не указан идентификатор пользователя.'
  })
}

const isLoading = ref(false)
const isInitialized = ref(false)
const user = ref<AdminUserInfoResponse['user'] | null>(null)

const roleLabelMap = {
  Admin: 'Администратор',
  Employee: 'Сотрудник',
  User: 'Пользователь'
} as const

const sourceLabelMap = {
  Submit: 'Самостоятельно',
  Manual: 'Создан вручную'
} as const

const clientTypeLabelMap = {
  Individual: 'Физическое лицо',
  Legal: 'Юридическое лицо'
} as const

const bookingStatusMap: Record<BookingStatus, { label: string, className: string }> = {
  SiteRequest: {
    label: 'Заявка с сайта',
    className: 'border-warning/30 bg-warning/10 text-warning'
  },
  InProgress: {
    label: 'В процессе',
    className: 'border-primary/20 bg-primary/10 text-primary'
  },
  Booked: {
    label: 'Забронирована',
    className: 'border-info/30 bg-info/10 text-info'
  },
  Cancelled: {
    label: 'Отменена',
    className: 'border-default bg-elevated text-muted'
  },
  Closed: {
    label: 'Закрыта',
    className: 'border-success/30 bg-success/10 text-success'
  },
  Overdue: {
    label: 'Просрочена',
    className: 'border-error/30 bg-error/10 text-error'
  }
}

const summary = computed(() => {
  const bookings = user.value?.bookings ?? []

  return {
    bookingsCount: bookings.length,
    overdueDebtAmount: bookings
      .filter(booking => booking.status === BookingStatus.Overdue)
      .reduce((total, booking) => total + booking.totalCost, 0),
    activeBookingsCount: bookings.filter(booking => (
      booking.status === BookingStatus.InProgress
      || booking.status === BookingStatus.SiteRequest
      || booking.status === BookingStatus.Booked
    )).length
  }
})

const bookingColumns = computed(() => [
  {
    accessorKey: 'id',
    header: 'Бронь'
  },
  {
    accessorKey: 'status',
    header: 'Статус'
  },
  {
    accessorKey: 'period',
    header: 'Период аренды'
  },
  {
    accessorKey: 'pickupPointLabel',
    header: 'Пункт выдачи'
  },
  {
    accessorKey: 'items',
    header: 'Товары'
  },
  {
    accessorKey: 'customer',
    header: 'Контакты в брони'
  },
  {
    accessorKey: 'amounts',
    header: 'Суммы'
  },
  {
    accessorKey: 'actions',
    header: ''
  }
])

const bookingRows = computed(() => user.value?.bookings ?? [])

const profileFields = computed(() => {
  if (!user.value) {
    return []
  }

  return [
    { label: 'ФИО', value: user.value.fullName },
    { label: 'Роль', value: roleLabelMap[user.value.role] },
    { label: 'Источник', value: sourceLabelMap[user.value.source] },
    { label: 'Временный пользователь', value: user.value.temporary ? 'Да' : 'Нет' },
    { label: 'Почта подтверждена', value: user.value.emailVerified ? 'Да' : 'Нет' },
    { label: 'Дата создания', value: formatDateTime(user.value.createdAt) }
  ]
})

const contactFields = computed(() => {
  if (!user.value) {
    return []
  }

  return [
    { label: 'Телефон', value: user.value.phone },
    { label: 'Почта', value: user.value.email },
    { label: 'Адрес', value: user.value.address },
    { label: 'Комментарий', value: user.value.comment }
  ]
})

const personalFields = computed(() => {
  if (!user.value) {
    return []
  }

  return [
    { label: 'Имя', value: user.value.name },
    { label: 'Фамилия', value: user.value.surname },
    { label: 'Отчество', value: user.value.patronymic },
    { label: 'Тип клиента', value: clientTypeLabelMap[user.value.clientType] },
    { label: 'Скидка', value: `${formatPrice(user.value.saleAmount)} ₽` },
    { label: 'Дата рождения', value: formatDate(user.value.birthday) },
    { label: 'Место рождения', value: user.value.birthPlace }
  ]
})

const passportFields = computed(() => {
  if (!user.value) {
    return []
  }

  return [
    { label: 'Серия паспорта', value: user.value.passportSeries },
    { label: 'Номер паспорта', value: user.value.passportNumber },
    { label: 'Кем выдан', value: user.value.passportIssuedBy },
    { label: 'Код подразделения', value: user.value.passportDepartmentCode },
    { label: 'Дата выдачи', value: formatDate(user.value.passportIssuedAt) }
  ]
})

function formatValue(value: string | null | undefined) {
  return value?.trim() || 'Не указано'
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return 'Не указано'
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(value))
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value))
}

async function initializeUser() {
  isLoading.value = true
  isInitialized.value = false

  try {
    const response = await fetchAdminUserInfo(props.userId)

    user.value = response.user
    isInitialized.value = true
  } catch (error) {
    if (error instanceof ApiError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.statusMessage
      })
    }

    throw error
  } finally {
    isLoading.value = false
  }
}

watch(
  () => props.userId,
  async (nextUserId, prevUserId) => {
    if (!nextUserId || nextUserId === prevUserId) {
      return
    }

    await initializeUser()
  }
)

await initializeUser()
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <UButton
          to="/admin/users"
          icon="i-lucide-arrow-left"
          variant="ghost"
        >
          Назад
        </UButton>
        <h2 class="text-2xl font-semibold text-highlighted sm:text-3xl">
          {{ user?.fullName || 'Карточка пользователя' }}
        </h2>
        <p class="text-sm text-muted">
          Полная информация по пользователю и все его брони.
        </p>
      </div>

      <UButton
        v-if="user"
        :to="`/admin/users/edit/${user.id}`"
        icon="i-lucide-pencil"
        class="justify-center rounded-2xl"
      >
        Редактировать
      </UButton>
    </div>

    <div
      v-if="isLoading && !isInitialized"
      class="space-y-4"
    >
      <div class="h-36 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-44 animate-pulse rounded-3xl border border-default bg-elevated/40" />
      <div class="h-64 animate-pulse rounded-3xl border border-default bg-elevated/40" />
    </div>

    <template v-else-if="user">
      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <p class="text-sm text-muted">
            Всего броней
          </p>
          <p class="mt-2 text-2xl font-semibold text-highlighted">
            {{ summary.bookingsCount }}
          </p>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <p class="text-sm text-muted">
            Активных и ожидающих
          </p>
          <p class="mt-2 text-2xl font-semibold text-highlighted">
            {{ summary.activeBookingsCount }}
          </p>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <p class="text-sm text-muted">
            Сумма просроченных долгов
          </p>
          <p class="mt-2 text-2xl font-semibold text-highlighted">
            {{ formatPrice(summary.overdueDebtAmount) }} ₽
          </p>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="space-y-2">
            <h3 class="text-lg font-semibold text-highlighted">
              Профиль
            </h3>
            <p class="text-sm text-muted">
              Основные данные пользователя.
            </p>
          </div>

          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div
              v-for="field in profileFields"
              :key="field.label"
              class="space-y-1"
            >
              <p class="text-sm text-muted">
                {{ field.label }}
              </p>
              <p class="font-medium text-highlighted">
                {{ field.value }}
              </p>
            </div>
          </div>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="space-y-2">
            <h3 class="text-lg font-semibold text-highlighted">
              Контакты
            </h3>
            <p class="text-sm text-muted">
              Контактные данные и комментарий.
            </p>
          </div>

          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div
              v-for="field in contactFields"
              :key="field.label"
              class="space-y-1"
            >
              <p class="text-sm text-muted">
                {{ field.label }}
              </p>
              <p class="font-medium text-highlighted">
                {{ formatValue(field.value) }}
              </p>
            </div>
          </div>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="space-y-2">
            <h3 class="text-lg font-semibold text-highlighted">
              Персональные данные
            </h3>
            <p class="text-sm text-muted">
              Личные данные клиента.
            </p>
          </div>

          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div
              v-for="field in personalFields"
              :key="field.label"
              class="space-y-1"
            >
              <p class="text-sm text-muted">
                {{ field.label }}
              </p>
              <p class="font-medium text-highlighted">
                {{ formatValue(field.value) }}
              </p>
            </div>
          </div>
        </div>

        <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
          <div class="space-y-2">
            <h3 class="text-lg font-semibold text-highlighted">
              Паспорт
            </h3>
            <p class="text-sm text-muted">
              Паспортные данные пользователя.
            </p>
          </div>

          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div
              v-for="field in passportFields"
              :key="field.label"
              class="space-y-1"
            >
              <p class="text-sm text-muted">
                {{ field.label }}
              </p>
              <p class="font-medium text-highlighted">
                {{ formatValue(field.value) }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div class="rounded-3xl border border-default bg-default p-5 shadow-sm sm:p-6">
        <div class="space-y-2">
          <h3 class="text-lg font-semibold text-highlighted">
            Брони пользователя
          </h3>
          <p class="text-sm text-muted">
            Все брони пользователя собраны в таблицу со статусами, составом и суммами.
          </p>
        </div>

        <div
          v-if="!user.bookings.length"
          class="mt-5 rounded-2xl border border-dashed border-default p-5 text-sm text-muted"
        >
          У пользователя пока нет броней.
        </div>

        <div
          v-else
          class="mt-5 overflow-hidden rounded-2xl border border-default"
        >
          <UTable
            :data="bookingRows"
            :columns="bookingColumns"
            class="w-full"
          >
            <template #id-cell="{ row }">
              <div class="min-w-[150px] space-y-1">
                <p class="font-medium text-highlighted">
                  Бронь #{{ row.original.id.slice(0, 8) }}
                </p>
                <p class="text-xs text-muted">
                  Создана {{ formatDateTime(row.original.createdAt) }}
                </p>
              </div>
            </template>

            <template #status-cell="{ row }">
              <span
                class="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
                :class="bookingStatusMap[row.original.status].className"
              >
                {{ bookingStatusMap[row.original.status].label }}
              </span>
            </template>

            <template #period-cell="{ row }">
              <div class="min-w-[180px] space-y-1">
                <p class="text-sm font-medium text-highlighted">
                  {{ formatDate(row.original.startDate) }} - {{ formatDate(row.original.endDate) }}
                </p>
                <p class="text-xs text-muted">
                  Закрытие: {{ formatDate(row.original.closeDate) }}
                </p>
              </div>
            </template>

            <template #pickupPointLabel-cell="{ row }">
              <div class="min-w-[180px] text-sm text-highlighted">
                {{ row.original.pickupPointLabel }}
              </div>
            </template>

            <template #items-cell="{ row }">
              <div
                v-if="row.original.items.length"
                class="min-w-[260px] space-y-1 text-sm"
              >
                <div
                  v-for="item in row.original.items"
                  :key="`${row.original.id}-${item.productId}`"
                  class="break-words"
                >
                  <NuxtLink
                    :to="`/product/${item.productId}`"
                    class="font-medium text-primary hover:underline"
                  >
                    {{ item.productName }}
                  </NuxtLink>
                  <span class="text-muted">
                    x{{ item.quantity }}
                  </span>
                </div>
              </div>
              <div
                v-else
                class="min-w-[260px] text-sm text-muted"
              >
                Нет товаров
              </div>
            </template>

            <template #customer-cell="{ row }">
              <div class="min-w-[220px] space-y-1 text-sm">
                <p class="font-medium text-highlighted">
                  {{ formatValue(row.original.customerName) }}
                </p>
                <p class="text-muted">
                  {{ formatValue(row.original.customerPhone) }}
                </p>
                <p class="text-muted break-all">
                  {{ formatValue(row.original.customerEmail) }}
                </p>
                <p
                  v-if="row.original.comment"
                  class="text-xs text-muted break-words"
                >
                  {{ row.original.comment }}
                </p>
              </div>
            </template>

            <template #amounts-cell="{ row }">
              <div class="min-w-[160px] space-y-1 text-sm">
                <p class="font-medium text-highlighted">
                  {{ formatPrice(row.original.totalCost) }} ₽
                </p>
                <p class="text-muted">
                  Залог: {{ formatPrice(row.original.deposit) }} ₽
                </p>
              </div>
            </template>

            <template #actions-cell="{ row }">
              <div class="flex justify-end">
                <UButton
                  :to="`/admin/bookings/${row.original.id}`"
                  color="primary"
                  variant="ghost"
                  size="sm"
                >
                  Редактировать
                </UButton>
              </div>
            </template>
          </UTable>
        </div>
      </div>
    </template>
  </section>
</template>
