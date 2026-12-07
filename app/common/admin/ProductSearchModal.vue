<script lang="ts" setup>
import type { ProductSearchDto, SearchType } from '#shared/types/admin/dto/product-search.dto'
import type {
  AdminProductSearchItemResponse,
  AdminProductSearchResponse
} from '#shared/types/admin/response/product-search.response'

import { computed, ref, watch } from 'vue'

import { ApiError, apiFetch } from '~/common/api/client'

const props = defineProps<{
  rentalPointId?: string | null
  forSale?: boolean
}>()

const emit = defineEmits<{
  select: [payload: {
    name: string
    SKU: string
    uuid: string
    dailyPrice: number
    deposit: number
    salePrice: number
    saleStock: number
    salePoints: AdminProductSearchItemResponse['salePoints']
    photoURL: string | null
    availableQuantity: number
  }]
}>()

const isOpen = defineModel<boolean>('open', {
  default: false
})

const searchType = ref<SearchType>('name')
const searchQuery = ref('')
const items = ref<AdminProductSearchItemResponse[]>([])
const isLoading = ref(false)
const errorMessage = ref('')
const activeRequestId = ref(0)

const searchTypeOptions = [
  { label: 'Название', value: 'name' satisfies SearchType },
  { label: 'Артикул', value: 'SKU' satisfies SearchType }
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

async function searchProducts() {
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
    const response = await apiFetch<AdminProductSearchResponse>('/api/admin/product/search', {
      method: 'POST',
      body: {
        searchType: searchType.value,
        query,
        rentalPointId: props.rentalPointId ?? null,
        forSale: props.forSale || undefined
      } satisfies ProductSearchDto,
      debounce: {
        ms: 300,
        key: 'admin-product-search-modal'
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
      : 'Не удалось выполнить поиск товаров'
  } finally {
    if (requestId === activeRequestId.value) {
      isLoading.value = false
    }
  }
}

function resetState() {
  activeRequestId.value += 1
  searchType.value = 'name'
  searchQuery.value = ''
  clearResults()
}

function handleSelect(item: AdminProductSearchItemResponse) {
  emit('select', {
    name: item.name,
    SKU: item.SKU,
    uuid: item.uuid,
    dailyPrice: item.dailyPrice,
    deposit: item.deposit,
    salePrice: item.salePrice,
    saleStock: item.saleStock,
    salePoints: item.salePoints,
    photoURL: item.photoURL,
    availableQuantity: item.availableQuantity
  })

  isOpen.value = false
}

watch(
  () => [normalizedQuery.value, searchType.value, isOpen.value, props.rentalPointId ?? null] as const,
  async ([query, _type, open]) => {
    if (!open) {
      return
    }

    if (!query) {
      activeRequestId.value += 1
      clearResults()
      return
    }

    await searchProducts()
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
    title="Поиск товара"
    :description="props.forSale
      ? 'Остаток списывается с выбранного пункта. Ниже видно, где товар ещё продаётся.'
      : props.rentalPointId
        ? 'Ищите товар по названию или по SKU в выбранном пункте проката'
        : 'Ищите товар по названию или по SKU'"
    :ui="{
      content: 'sm:max-w-3xl',
      body: 'p-5 sm:p-6'
    }"
  >
    <template #body>
      <div class="space-y-5">
        <div class="space-y-4">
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
              size="md"
              :placeholder="searchType === 'SKU' ? 'Введите SKU товара' : 'Введите название товара'"
              autofocus
            />
          </UFormField>
        </div>

        <div
          class="space-y-3"
        >
          <div
            v-if="isLoading"
            class="space-y-3"
          >
            <div
              v-for="index in 4"
              :key="index"
              class="h-20 animate-pulse rounded-2xl border border-default bg-elevated/40"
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
            Товары не найдены.
          </div>

          <div
            v-else
            class="max-h-[55vh] space-y-2 overflow-y-auto pr-1"
          >
            <button
              v-for="item in items"
              :key="item.uuid"
              type="button"
              class="flex w-full items-start gap-4 rounded-2xl border border-default bg-default px-4 py-3 text-left transition hover:border-primary/30 hover:bg-primary/5"
              @click="handleSelect(item)"
            >
              <div class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-default bg-elevated">
                <img
                  v-if="item.photoURL"
                  :src="item.photoURL"
                  :alt="item.name"
                  class="size-full object-cover"
                >
                <UIcon
                  v-else
                  name="i-lucide-package"
                  class="size-6 text-muted"
                />
              </div>

              <div class="min-w-0 flex-1">
                <p class="truncate font-medium text-highlighted">
                  {{ item.name }}
                </p>
                <div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
                  <span>SKU: {{ item.SKU }}</span>
                  <span>{{ item.subcategoryName ?? 'Без подкатегории' }}</span>
                  <span>{{ new Intl.NumberFormat('ru-RU').format(item.dailyPrice) }} ₽/сут</span>
                  <span>Залог: {{ new Intl.NumberFormat('ru-RU').format(item.deposit) }} ₽</span>
                </div>
                <p v-if="props.forSale && item.salePoints?.length" class="mt-1 text-sm text-muted">
                  <span
                    v-for="point in item.salePoints"
                    :key="point.rentalPointId"
                    class="mr-3 inline-block"
                  >
                    {{ point.label }} — {{ point.saleStock }} шт.
                  </span>
                </p>
                <p v-else class="mt-1 truncate text-sm text-muted">
                  {{ item.rentPointName }}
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
