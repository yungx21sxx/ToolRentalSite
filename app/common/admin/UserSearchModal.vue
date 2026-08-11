<script lang="ts" setup>
import type { SearchType, UserSearchDto } from '#shared/types/admin/dto/user-search-dto'
import type {
  AdminUserSearchItemResponse,
  AdminUserSearchResponse
} from '#shared/types/admin/response/user-search-response'

import { computed, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'

const emit = defineEmits<{
  select: [payload: AdminUserSearchItemResponse]
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const searchType = ref<SearchType>('full-name')
const searchQuery = ref('')
const items = ref<AdminUserSearchItemResponse[]>([])
const isLoading = ref(false)
const errorMessage = ref('')
const activeRequestId = ref(0)

const searchTypeOptions = [
  { label: 'ФИО', value: 'full-name' satisfies SearchType },
  { label: 'Телефон', value: 'phone' satisfies SearchType }
]

const normalizedQuery = computed(() => {
  return searchQuery.value.trim()
})

const hasQuery = computed(() => {
  return normalizedQuery.value.length > 0
})

const isEmpty = computed(() => {
  return hasQuery.value && !isLoading.value && !errorMessage.value && items.value.length === 0
})

function clearResults() {
  items.value = []
  isLoading.value = false
  errorMessage.value = ''
}

async function searchUsers() {
  const query = normalizedQuery.value

  if (!query) {
    clearResults()
    return
  }

  const requestId = activeRequestId.value + 1
  activeRequestId.value = requestId
  isLoading.value = true
  errorMessage.value = ''

  try {
    const response = await apiFetch<AdminUserSearchResponse>('/api/admin/users/search', {
      method: 'POST',
      body: {
        type: searchType.value,
        query
      } satisfies UserSearchDto,
      debounce: {
        ms: 300,
        key: 'admin-user-search-modal'
      }
    })

    if (requestId !== activeRequestId.value || query !== normalizedQuery.value) {
      return
    }

    items.value = response.items
  } catch (error) {
    if (requestId !== activeRequestId.value) {
      return
    }

    items.value = []
    errorMessage.value = error instanceof ApiError
      ? error.statusMessage
      : 'Не удалось выполнить поиск пользователей'
  } finally {
    if (requestId === activeRequestId.value) {
      isLoading.value = false
    }
  }
}

function resetState() {
  activeRequestId.value += 1
  searchType.value = 'full-name'
  searchQuery.value = ''
  clearResults()
}

function handleSelect(item: AdminUserSearchItemResponse) {
  emit('select', item)

  isOpen.value = false
}

watch(
  () => [normalizedQuery.value, searchType.value, isOpen.value] as const,
  async ([query, _type, open]) => {
    if (!open) {
      return
    }

    if (!query) {
      activeRequestId.value += 1
      clearResults()
      return
    }

    await searchUsers()
  }
)

watch(
  () => isOpen.value,
  (open) => {
    if (!open) {
      resetState()
    }
  }
)
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Поиск пользователя"
    description="Ищите по номеру телефона или по ФИО"
    :ui="{
      content: 'sm:max-w-2xl',
      body: 'p-5 sm:p-6'
    }"
  >
    <template #body>
      <div class="space-y-5">
        <div class="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <UFormField label="Тип поиска">
            <USelect
              v-model="searchType"
              :items="searchTypeOptions"
              value-key="value"
              label-key="label"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Запрос">
            <UInput
              v-model="searchQuery"
              icon="i-lucide-search"
              class="w-full"
              size="lg"
              :placeholder="searchType === 'phone' ? 'Введите номер телефона' : 'Введите имя фамилию отчество'"
              autofocus
            />
          </UFormField>
        </div>

        <div
          v-if="!hasQuery"
          class="rounded-2xl border border-dashed border-default p-4 text-sm text-muted"
        >
          Для поиска по ФИО вводите значения в порядке: имя, фамилия, отчество. Отчество можно не указывать.
        </div>

        <div
          v-else
          class="space-y-3"
        >
          <div
            v-if="isLoading"
            class="space-y-3"
          >
            <div
              v-for="index in 4"
              :key="index"
              class="h-16 animate-pulse rounded-2xl border border-default bg-elevated/40"
            />
          </div>

          <UAlert
            v-else-if="errorMessage"
            color="error"
            variant="soft"
            icon="i-lucide-circle-alert"
            :description="errorMessage"
          />

          <div
            v-else-if="isEmpty"
            class="rounded-2xl border border-dashed border-default p-4 text-sm text-muted"
          >
            Пользователи не найдены.
          </div>

          <div
            v-else
            class="max-h-[55vh] space-y-2 overflow-y-auto pr-1"
          >
            <button
              v-for="item in items"
              :key="item.uuid"
              type="button"
              class="flex w-full items-start justify-between gap-4 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:border-primary/30 hover:bg-primary/5"
              @click="handleSelect(item)"
            >
              <div class="min-w-0">
                <p class="truncate font-medium text-highlighted">
                  {{ item.fullName }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ item.phone }}
                </p>
                <p
                  v-if="item.email"
                  class="mt-1 truncate text-sm text-muted"
                >
                  {{ item.email }}
                </p>
              </div>

              <span class="shrink-0 text-sm font-medium text-primary">
                Выбрать
              </span>
            </button>
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
